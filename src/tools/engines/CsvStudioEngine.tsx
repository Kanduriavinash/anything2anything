import { useMemo, useRef, useState } from 'react';
import { BarChart3, Download, Sparkles } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import {
  parseDelimitedWithLines,
  resolveCsvStructure,
  rowsToJsonObjects,
} from '../../utils/csvTools';
import { downloadBlob, downloadText } from '../../utils/download';
import { useTextHandoff } from '../../utils/useToolHandoff';

const SAMPLE_CSV = `id,product,category,revenue,units
1,Standing Desk Lamp,Home Office,4200,35
2,LocalVault CLI,Software,2900,145
3,VectorCAD Kit,CAD,5400,27
4,AudioDSP Pack,Media,1850,92
5,PDF Studio Core,Docs,6100,120`;

function serializeDelimited(rows: string[][], delimiter: string): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const needsQuote = c.includes(delimiter) || c.includes('"') || c.includes('\n');
          return needsQuote ? `"${c.replace(/"/g, '""')}"` : c;
        })
        .join(delimiter)
    )
    .join('\n');
}

export function CsvStudioEngine({ mode }: { mode: string }) {
  const [raw, setRaw] = useState(SAMPLE_CSV);
  const [delimiter, setDelimiter] = useState(mode === 'tsv-to-csv' ? '\t' : ',');
  const [outDelimiter, setOutDelimiter] = useState(mode === 'csv-to-tsv' ? '\t' : ',');
  const [filterText, setFilterText] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [view, setView] = useState<'grid' | 'json' | 'analyze' | 'chart' | 'sql'>(
    mode === 'to-json'
      ? 'json'
      : mode === 'analyzer' || mode === 'missing' || mode === 'validator'
        ? 'analyze'
        : mode === 'chart'
          ? 'chart'
          : mode === 'to-sql'
            ? 'sql'
            : 'grid'
  );
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [labelCol, setLabelCol] = useState(1);
  const [valueCol, setValueCol] = useState(3);
  const [colA, setColA] = useState(1);
  const [colB, setColB] = useState(2);
  const [splitSep, setSplitSep] = useState(' ');
  const svgRef = useRef<SVGSVGElement>(null);

  useTextHandoff((txt) => setRaw(txt));

  const parsedWithLines = useMemo(() => parseDelimitedWithLines(raw, delimiter), [raw, delimiter]);
  const parsed = useMemo(() => parsedWithLines.map((r) => r.cells), [parsedWithLines]);
  const rawHeaders = useMemo(() => parsedWithLines[0]?.cells ?? [], [parsedWithLines]);
  const bodyRowsWithLines = useMemo(() => parsedWithLines.slice(1), [parsedWithLines]);
  const bodyRows = useMemo(() => bodyRowsWithLines.map((r) => r.cells), [bodyRowsWithLines]);

  const structure = useMemo(
    () => resolveCsvStructure(rawHeaders, bodyRowsWithLines),
    [rawHeaders, bodyRowsWithLines]
  );
  const headers = structure.resolvedHeaders;

  const filteredSorted = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    let list = q ? bodyRows.filter((r) => r.some((c) => c.toLowerCase().includes(q))) : [...bodyRows];
    if (sortCol !== null) {
      list.sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const an = Number(av);
        const bn = Number(bv);
        const cmp = !Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== ''
          ? an - bn
          : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [bodyRows, filterText, sortCol, sortAsc]);

  const jsonOutput = useMemo(
    () => JSON.stringify(rowsToJsonObjects(headers, filteredSorted), null, 2),
    [headers, filteredSorted]
  );

  const sqlOutput = useMemo(() => {
    if (headers.length === 0) return '';
    const cols = headers.map((h) => h.replace(/[^a-zA-Z0-9_]/g, '_') || 'col');
    return filteredSorted
      .map((r) => {
        const vals = cols.map((_, i) => `'${(r[i] ?? '').replace(/'/g, "''")}'`);
        return `INSERT INTO csv_data (${cols.join(', ')}) VALUES (${vals.join(', ')});`;
      })
      .join('\n');
  }, [headers, filteredSorted]);

  const analysisReport = useMemo(() => {
    const colMismatch = structure.mismatches.length;
    const lines = [
      `Columns: ${rawHeaders.length}${structure.extraColumnsAdded.length ? ` (+${structure.extraColumnsAdded.length} extra)` : ''} · Data rows: ${bodyRows.length} · Row width mismatches: ${colMismatch}`,
      ...(structure.duplicateRenames.length > 0
        ? [`Duplicate headers renamed: ${structure.duplicateRenames.map((d) => `"${d.original}" -> ${d.renamedTo.join(', ')}`).join('; ')}`]
        : []),
      ...structure.mismatches.map(
        (m) => `Line ${m.line}: expected ${m.expected} columns, found ${m.actual} (${m.kind === 'extra' ? 'extra cell preserved' : 'short row'})`
      ),
      '',
      ...headers.map((h, idx) => {
        const vals = bodyRows.map((r) => (r[idx] ?? '').trim());
        const missing = vals.filter((v) => v === '').length;
        const nums = vals.filter((v) => v !== '' && !Number.isNaN(Number(v))).map(Number);
        const isNum = nums.length === vals.length - missing && nums.length > 0;
        const distinct = new Set(vals.filter(Boolean)).size;
        return `[${idx}] ${h} -> type=${isNum ? 'NUMBER' : 'TEXT'} | distinct=${distinct} | missing=${missing}${
          isNum ? ` | min=${Math.min(...nums)} max=${Math.max(...nums)}` : ''
        }`;
      }),
    ];
    return lines.join('\n');
  }, [headers, rawHeaders.length, bodyRows, structure]);

  const chartData = useMemo(() => {
    return filteredSorted.slice(0, 24).map((r) => ({
      label: r[labelCol] || '?',
      value: Math.max(0, Number(r[valueCol]) || 0),
    }));
  }, [filteredSorted, labelCol, valueCol]);

  const maxChartVal = Math.max(1, ...chartData.map((d) => d.value));

  return (
    <div className="space-y-4">
      <div className="terminal-panel rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <label className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer">
            <span>Open CSV</span>
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setRaw(await f.text());
              }}
            />
          </label>
          <button type="button" onClick={() => setRaw(SAMPLE_CSV)} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Sample</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const cleaned = parsed.map((r) => r.map((c) => c.trim()));
              setRaw(serializeDelimited(cleaned, delimiter));
            }}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Trim &amp; clean
          </button>
          <button
            type="button"
            onClick={() => {
              const seen = new Set<string>();
              const deduped = [headers, ...bodyRows.filter((r) => {
                const k = JSON.stringify(r);
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
              })];
              setRaw(serializeDelimited(deduped, delimiter));
            }}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Remove duplicates
          </button>
          <button
            type="button"
            onClick={() => {
              const updated = parsed.map((row, rIdx) => {
                const val = row[colA] ?? '';
                const [left, ...rest] = val.split(splitSep);
                const right = rest.join(splitSep);
                const copy = [...row];
                copy.splice(colA, 1, rIdx === 0 ? `${val}_a` : left, rIdx === 0 ? `${val}_b` : right);
                return copy;
              });
              setRaw(serializeDelimited(updated, delimiter));
            }}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Split col {colA}
          </button>
          <button
            type="button"
            onClick={() => {
              if (colA === colB || headers.length < 2) return;
              const updated = parsed.map((row) => {
                const merged = `${row[colA] ?? ''}${splitSep}${row[colB] ?? ''}`.trim();
                const copy = [...row];
                copy[colA] = merged;
                return copy.filter((_, idx) => idx !== colB);
              });
              setRaw(serializeDelimited(updated, delimiter));
            }}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Merge cols {colA}+{colB}
          </button>
          <input value={splitSep} onChange={(e) => setSplitSep(e.target.value)} title="Split/Merge separator" className="terminal-input w-12 px-1.5 py-1 rounded text-center" />
          <select value={colA} onChange={(e) => setColA(Number(e.target.value))} className="terminal-input px-1.5 py-1 rounded">
            {headers.map((h, i) => <option key={i} value={i}>A:{h || i}</option>)}
          </select>
          <select value={colB} onChange={(e) => setColB(Number(e.target.value))} className="terminal-input px-1.5 py-1 rounded">
            {headers.map((h, i) => <option key={i} value={i}>B:{h || i}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span>Input delimiter:</span>
          <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="terminal-input px-2 py-1 rounded">
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (\t)</option>
            <option value="|">Pipe (|)</option>
          </select>
          <span>Output delimiter:</span>
          <select value={outDelimiter} onChange={(e) => setOutDelimiter(e.target.value)} className="terminal-input px-2 py-1 rounded">
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (\t)</option>
            <option value="|">Pipe (|)</option>
          </select>
          <button
            type="button"
            onClick={() => downloadText(serializeDelimited([headers, ...filteredSorted], outDelimiter), outDelimiter === '\t' ? 'export.tsv' : 'export.csv')}
            className="terminal-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['grid', 'Spreadsheet Grid'],
              ['analyze', 'Analyzer & Validator'],
              ['chart', 'SVG Chart'],
              ['json', 'JSON Output'],
              ['sql', 'SQL Inserts'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`px-2.5 py-1 rounded border cursor-pointer ${
                view === id
                  ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter rows..."
          className="terminal-input px-2.5 py-1 rounded w-48"
        />
      </div>

      <div className="terminal-panel rounded-lg overflow-hidden">
        <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          Raw CSV ({bodyRows.length} rows × {rawHeaders.length} header columns{structure.extraColumnsAdded.length > 0 ? ` + ${structure.extraColumnsAdded.length} extra` : ''})
        </div>
        <textarea rows={6} value={raw} onChange={(e) => setRaw(e.target.value)} className="terminal-input w-full p-3 font-mono text-xs border-0" />
      </div>

      {(structure.duplicateRenames.length > 0 || structure.mismatches.length > 0) && (
        <div className="p-3 rounded-lg border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-xs text-[var(--accent-amber)] space-y-1">
          {structure.duplicateRenames.map((d) => (
            <div key={d.original}>
              <strong>Duplicate header &quot;{d.original}&quot;:</strong> renamed to {d.renamedTo.join(', ')} so no column values are overwritten.
            </div>
          ))}
          {structure.mismatches.slice(0, 8).map((m) => (
            <div key={`${m.line}-${m.actual}`}>
              <strong>Row width mismatch on line {m.line}:</strong> expected {m.expected} column{m.expected === 1 ? '' : 's'}, found {m.actual} (
              {m.kind === 'extra'
                ? `extra cell${m.actual - m.expected === 1 ? '' : 's'} preserved under ${structure.extraColumnsAdded.join(', ')}`
                : 'missing cell(s) padded with empty string'}
              ).
            </div>
          ))}
          {structure.mismatches.length > 8 && (
            <div>…and {structure.mismatches.length - 8} more mismatched row(s). Check the Analyzer tab for the full list.</div>
          )}
        </div>
      )}

      {view === 'grid' && (
        <div className="terminal-panel rounded-lg overflow-auto max-h-[420px] terminal-scrollbar">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
              <tr>
                {headers.map((h, i) => (
                  <th
                    key={i}
                    onClick={() => {
                      if (sortCol === i) setSortAsc((s) => !s);
                      else {
                        setSortCol(i);
                        setSortAsc(true);
                      }
                    }}
                    className="px-3 py-2 text-[var(--accent-emerald)] cursor-pointer hover:underline"
                  >
                    {h || `Col ${i + 1}`} {sortCol === i ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredSorted.slice(0, 250).map((r, rIdx) => (
                <tr key={rIdx} className="hover:bg-[var(--bg-hover)]">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-1.5 text-[var(--text-primary)]">{r[cIdx] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === 'analyze' && <CodeBlock title="CSV summary" value={analysisReport} filename="csv-profile.txt" />}
      {view === 'json' && <CodeBlock title="JSON output" value={jsonOutput} filename="data.json" />}
      {view === 'sql' && <CodeBlock title="SQL inserts" value={sqlOutput} filename="inserts.sql" />}

      {view === 'chart' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <BarChart3 className="w-4 h-4 text-[var(--accent-emerald)]" />
            <select value={chartType} onChange={(e) => setChartType(e.target.value as typeof chartType)} className="terminal-input px-2 py-1 rounded">
              <option value="bar">Bar Chart</option>
              <option value="line">Line Chart</option>
              <option value="pie">Pie Chart</option>
            </select>
            <label>Label:
              <select value={labelCol} onChange={(e) => setLabelCol(Number(e.target.value))} className="terminal-input ml-1 px-2 py-1 rounded">
                {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
              </select>
            </label>
            <label>Value:
              <select value={valueCol} onChange={(e) => setValueCol(Number(e.target.value))} className="terminal-input ml-1 px-2 py-1 rounded">
                {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                if (!svgRef.current) return;
                const xml = new XMLSerializer().serializeToString(svgRef.current);
                downloadBlob(new Blob([xml], { type: 'image/svg+xml' }), 'csv-chart.svg');
              }}
              className="terminal-btn-primary ml-auto px-3 py-1 rounded cursor-pointer"
            >
              Export SVG
            </button>
          </div>

          <svg ref={svgRef} viewBox="0 0 720 300" className="w-full max-w-3xl mx-auto bg-[var(--bg-input)] rounded border border-[var(--border-subtle)]">
            {chartType === 'bar' && chartData.map((d, i) => {
              const barW = Math.max(12, 620 / Math.max(1, chartData.length) - 10);
              const x = 50 + i * (620 / Math.max(1, chartData.length));
              const h = (d.value / maxChartVal) * 210;
              return (
                <g key={i}>
                  <rect x={x} y={245 - h} width={barW} height={h} fill="#10b981" rx={3} />
                  <text x={x + barW / 2} y={265} fill="#8b9bb4" fontSize="10" textAnchor="middle">{d.label.slice(0, 10)}</text>
                  <text x={x + barW / 2} y={238 - h} fill="#34d399" fontSize="10" textAnchor="middle">{d.value}</text>
                </g>
              );
            })}
            {chartType === 'line' && chartData.length > 0 && (
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                points={chartData
                  .map((d, i) => `${60 + (i * 600) / Math.max(1, chartData.length - 1)},${245 - (d.value / maxChartVal) * 200}`)
                  .join(' ')}
              />
            )}
            {chartType === 'pie' && (() => {
              const sum = Math.max(1, chartData.reduce((s, d) => s + d.value, 0));
              let angle = 0;
              const palette = ['#10b981', '#f59e0b', '#06b6d4', '#a78bfa', '#ec4899', '#34d399'];
              return chartData.map((d, i) => {
                const slice = (d.value / sum) * Math.PI * 2;
                const x1 = 360 + 105 * Math.cos(angle);
                const y1 = 150 + 105 * Math.sin(angle);
                const x2 = 360 + 105 * Math.cos(angle + slice);
                const y2 = 150 + 105 * Math.sin(angle + slice);
                const large = slice > Math.PI ? 1 : 0;
                const path = `M 360 150 L ${x1} ${y1} A 105 105 0 ${large} 1 ${x2} ${y2} Z`;
                angle += slice;
                return <path key={i} d={path} fill={palette[i % palette.length]} stroke="#06080c" strokeWidth="1.5" />;
              });
            })()}
          </svg>
        </div>
      )}
    </div>
  );
}
