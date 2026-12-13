import { useEffect, useMemo, useState } from 'react';
import * as yaml from 'js-yaml';
import { ChevronDown, ChevronRight, Copy, Download, Sparkles } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { copyToClipboard, downloadText } from '../../utils/download';
import { useTextHandoff } from '../../utils/useToolHandoff';

type JsonTab = 'raw' | 'tree' | 'table' | 'yaml' | 'csv' | 'ts' | 'sql' | 'jsonpath' | 'schema' | 'diff';

function tabForMode(mode: string): JsonTab {
  switch (mode) {
    case 'viewer':
      return 'tree';
    case 'yaml-to-json':
      return 'yaml';
    case 'to-csv':
      return 'csv';
    case 'to-ts':
      return 'ts';
    case 'to-sql':
      return 'sql';
    case 'jsonpath':
      return 'jsonpath';
    case 'schema':
      return 'schema';
    case 'diff':
      return 'diff';
    default:
      return 'raw';
  }
}

const SAMPLE_JSON = JSON.stringify(
  [
    { id: 101, name: 'Nova Core', role: 'admin', active: true, latencyMs: 12, tags: ['local', 'crypto'] },
    { id: 102, name: 'Edge Node', role: 'worker', active: true, latencyMs: 28, tags: ['pdf', 'canvas'] },
    { id: 103, name: 'Archive Vault', role: 'storage', active: false, latencyMs: 45, tags: ['zip', 'aes'] },
  ],
  null,
  2
);

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.map(([k, v]) => [k, sortKeysDeep(v)]));
  }
  return val;
}

function flattenObj(val: unknown, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    for (const [k, v] of Object.entries(val)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) flattenObj(v, nextKey, out);
      else out[nextKey] = v;
    }
  } else {
    out[prefix || 'value'] = val;
  }
  return out;
}

function unflattenObj(obj: Record<string, unknown>): Record<string, unknown> {
  const res: Record<string, unknown> = {};
  for (const [flatKey, val] of Object.entries(obj)) {
    const parts = flatKey.split('.');
    let cur = res;
    for (let i = 0; i < parts.length - 1; i += 1) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = val;
  }
  return res;
}

function jsonToTs(val: unknown, name = 'RootObject'): string {
  const sample = Array.isArray(val) ? val[0] : val;
  if (!sample || typeof sample !== 'object') return `export type ${name} = ${typeof sample};`;
  const lines = [`export interface ${name} {`];
  for (const [k, v] of Object.entries(sample)) {
    const t = Array.isArray(v)
      ? `${v.length > 0 ? typeof v[0] : 'unknown'}[]`
      : v === null
        ? 'null'
        : typeof v === 'object'
          ? 'Record<string, unknown>'
          : typeof v;
    lines.push(`  ${/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k)}: ${t};`);
  }
  lines.push('}');
  return lines.join('\n');
}

function jsonToCsv(val: unknown): string {
  const arr = Array.isArray(val) ? val : [val];
  const objs: Array<Record<string, unknown>> = arr.map((item) =>
    item && typeof item === 'object' ? flattenObj(item) : { value: item }
  );
  const cols = Array.from(new Set(objs.flatMap((o) => Object.keys(o))));
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [cols.map(esc).join(','), ...objs.map((o) => cols.map((c) => esc(o[c])).join(','))].join('\n');
}

function jsonToSql(val: unknown, table = 'records'): string {
  const arr = Array.isArray(val) ? val : [val];
  const objs = arr.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
  if (objs.length === 0) return '-- Input must contain an object or array of objects';
  const cols = Array.from(new Set(objs.flatMap((o) => Object.keys(o))));
  const ddl = `CREATE TABLE ${table} (\n${cols.map((c) => `  ${c} TEXT`).join(',\n')}\n);`;
  const inserts = objs.map((o) => {
    const vals = cols.map((c) => {
      const v = o[c];
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'number' || typeof v === 'boolean') return String(v);
      return `'${String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/'/g, "''")}'`;
    });
    return `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`;
  });
  return `${ddl}\n\n${inserts.join('\n')}`;
}

function evalJsonPath(data: unknown, expr: string): unknown {
  const clean = expr.trim().replace(/^\$\.?/, '');
  if (!clean) return data;
  const parts = clean.split('.').filter(Boolean);
  let current: unknown[] = [data];
  for (const part of parts) {
    const next: unknown[] = [];
    const arrMatch = part.match(/^([^[]*)\[(\*|\d+)\]$/);
    for (const item of current) {
      if (arrMatch) {
        const key = arrMatch[1];
        const idx = arrMatch[2];
        const target = key && item && typeof item === 'object' ? (item as Record<string, unknown>)[key] : item;
        if (Array.isArray(target)) {
          if (idx === '*') next.push(...target);
          else if (target[Number(idx)] !== undefined) next.push(target[Number(idx)]);
        }
      } else if (item && typeof item === 'object' && part in (item as Record<string, unknown>)) {
        next.push((item as Record<string, unknown>)[part]);
      }
    }
    current = next;
  }
  return current.length === 1 ? current[0] : current;
}

function inferJsonSchema(val: unknown): unknown {
  if (val === null) return { type: 'null' };
  if (Array.isArray(val)) {
    return { type: 'array', items: val.length > 0 ? inferJsonSchema(val[0]) : {} };
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    return {
      type: 'object',
      properties: Object.fromEntries(entries.map(([k, v]) => [k, inferJsonSchema(v)])),
      required: entries.map(([k]) => k),
    };
  }
  return { type: typeof val };
}

function TreeNode({ name, value }: { name: string; value: unknown }) {
  const [open, setOpen] = useState(true);
  const isObj = value !== null && typeof value === 'object';
  if (!isObj) {
    return (
      <div className="pl-4 py-0.5 font-mono text-xs flex gap-2">
        <span className="text-[var(--accent-emerald)]">{name}:</span>
        <span className="text-[var(--accent-amber)] break-all">{JSON.stringify(value)}</span>
      </div>
    );
  }
  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);
  return (
    <div className="pl-3 font-mono text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 py-0.5 text-[var(--text-primary)] hover:text-[var(--accent-emerald)] cursor-pointer"
      >
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        <span>{name}</span>
        <span className="text-[var(--text-muted)]">
          {Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="border-l border-[var(--border-subtle)] ml-1.5">
          {entries.map(([k, v]) => (
            <TreeNode key={k} name={k} value={v} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonStudioEngine({ mode }: { mode: string }) {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [compareInput, setCompareInput] = useState('[\n  {"id": 101, "name": "Nova Core", "role": "owner"}\n]');
  const [tab, setTab] = useState<JsonTab>(() => tabForMode(mode));
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [jsonl, setJsonl] = useState(false);
  const [sortKeys, setSortKeys] = useState(mode === 'sort-keys');
  const [jsonPathExpr, setJsonPathExpr] = useState('$[*].name');
  const [yamlText, setYamlText] = useState('');

  useTextHandoff((txt) => {
    setInput(txt);
  });

  useEffect(() => {
    setTab(tabForMode(mode));
    if (mode === 'sort-keys') setSortKeys(true);
  }, [mode]);

  const parsed = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return { ok: false as const, error: 'Empty buffer', data: null };
    try {
      let data: unknown;
      if (jsonl) {
        data = trimmed.split('\n').filter(Boolean).map((line) => JSON.parse(line));
      } else if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
        data = JSON.parse(trimmed);
      } else {
        data = yaml.load(trimmed);
      }
      if (sortKeys) data = sortKeysDeep(data);
      return { ok: true as const, error: null, data };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid JSON/YAML', data: null };
    }
  }, [input, jsonl, sortKeys]);

  const spaceArg = indent === 'tab' ? '\t' : Number(indent);

  const outputByTab = useMemo(() => {
    if (!parsed.ok) return `// Parse Error: ${parsed.error}`;
    const d = parsed.data;
    switch (tab) {
      case 'yaml':
        return yaml.dump(d, { indent: 2 });
      case 'csv':
        return jsonToCsv(d);
      case 'ts':
        return jsonToTs(d);
      case 'sql':
        return jsonToSql(d);
      case 'jsonpath':
        return JSON.stringify(evalJsonPath(d, jsonPathExpr), null, 2);
      case 'schema':
        return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...((inferJsonSchema(d) as object) ?? {}) }, null, 2);
      case 'diff': {
        try {
          const b = JSON.parse(compareInput);
          const aFlat = flattenObj(sortKeysDeep(d));
          const bFlat = flattenObj(sortKeysDeep(b));
          const keys = Array.from(new Set([...Object.keys(aFlat), ...Object.keys(bFlat)])).sort();
          const lines = keys
            .filter((k) => JSON.stringify(aFlat[k]) !== JSON.stringify(bFlat[k]))
            .map((k) => `${k}:\n  - A: ${JSON.stringify(aFlat[k])}\n  + B: ${JSON.stringify(bFlat[k])}`);
          return lines.length > 0 ? lines.join('\n') : 'NO_STRUCTURAL_DIFF (Identical)';
        } catch (err) {
          return `Compare JSON Error: ${err instanceof Error ? err.message : 'Invalid JSON B'}`;
        }
      }
      default:
        if (mode === 'flatten') return JSON.stringify(flattenObj(d), null, spaceArg);
        if (mode === 'unflatten' && d && typeof d === 'object' && !Array.isArray(d)) {
          return JSON.stringify(unflattenObj(d as Record<string, unknown>), null, spaceArg);
        }
        if (mode === 'escape') return JSON.stringify(JSON.stringify(d, null, spaceArg));
        if (mode === 'unescape') return typeof d === 'string' ? d : JSON.stringify(d, null, spaceArg);
        return JSON.stringify(d, null, mode === 'minifier' ? 0 : spaceArg);
    }
  }, [parsed, tab, spaceArg, jsonPathExpr, compareInput, mode]);

  const tableRows = useMemo(() => {
    if (!parsed.ok) return { cols: [] as string[], rows: [] as Record<string, unknown>[] };
    const arr = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
    const objs: Array<Record<string, unknown>> = arr.map((x) =>
      x && typeof x === 'object' ? flattenObj(x) : { value: x }
    );
    const cols = Array.from(new Set(objs.flatMap((o) => Object.keys(o))));
    return { cols, rows: objs };
  }, [parsed]);

  const byteLen = new Blob([input]).size;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="terminal-panel rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <label className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer">
            <span>OPEN_FILE</span>
            <input
              type="file"
              accept=".json,.jsonl,.yaml,.yml,.txt"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setInput(await f.text());
              }}
            />
          </label>
          <button type="button" onClick={() => setInput(SAMPLE_JSON)} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>SAMPLE</span>
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => parsed.ok && setInput(JSON.stringify(parsed.data, null, spaceArg))}
            className="terminal-btn-primary px-2.5 py-1.5 rounded cursor-pointer"
          >
            BEAUTIFY
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => parsed.ok && setInput(JSON.stringify(parsed.data))}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            MINIFY
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => parsed.ok && setInput(JSON.stringify(flattenObj(parsed.data), null, 2))}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            FLATTEN
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => {
              if (parsed.ok && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
                setInput(JSON.stringify(unflattenObj(parsed.data as Record<string, unknown>), null, 2));
              }
            }}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            UNFLATTEN
          </button>
          <button
            type="button"
            onClick={() => {
              if (mode === 'unescape') {
                try { setInput(String(JSON.parse(input))); } catch { setInput(input.replace(/\\"/g, '"').replace(/\\n/g, '\n')); }
              } else {
                setInput(JSON.stringify(input));
              }
            }}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            {mode === 'unescape' ? 'UNESCAPE' : 'ESCAPE_STR'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={indent} onChange={(e) => setIndent(e.target.value as typeof indent)} className="terminal-input px-2 py-1 rounded">
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} />
            <span>Sort keys</span>
          </label>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input type="checkbox" checked={jsonl} onChange={(e) => setJsonl(e.target.checked)} />
            <span>JSONL</span>
          </label>
          <span className={`px-2 py-0.5 rounded border ${parsed.ok ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
            {parsed.ok ? 'VALID' : 'INVALID'} · {byteLen} B
          </span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-1.5 p-2 terminal-panel rounded-lg font-mono text-[11px]">
        {(
          [
            ['raw', 'Raw JSON'],
            ['tree', 'Tree'],
            ['table', 'Table'],
            ['yaml', 'YAML ↔ JSON'],
            ['csv', 'CSV'],
            ['ts', 'TypeScript'],
            ['sql', 'SQL'],
            ['jsonpath', 'JSONPath'],
            ['schema', 'Schema'],
            ['diff', 'JSON Diff'],
          ] as Array<[JsonTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-2.5 py-1 rounded border cursor-pointer ${
              tab === id
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Split Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="terminal-panel rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)]">
              INPUT_BUFFER (JSON / YAML / JSONL)
            </div>
            <textarea
              rows={18}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              className="terminal-input w-full p-3 font-mono text-xs border-0 focus:ring-0"
            />
          </div>
          {tab === 'diff' && (
            <div className="terminal-panel rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] font-mono text-xs text-[var(--accent-amber)]">
                COMPARE_JSON_B
              </div>
              <textarea
                rows={8}
                value={compareInput}
                onChange={(e) => setCompareInput(e.target.value)}
                spellCheck={false}
                className="terminal-input w-full p-3 font-mono text-xs border-0"
              />
            </div>
          )}
        </div>

        <div className="space-y-3">
          {tab === 'jsonpath' && (
            <div className="terminal-panel rounded-lg p-3 flex items-center gap-2 font-mono text-xs">
              <span>PATH:</span>
              <input value={jsonPathExpr} onChange={(e) => setJsonPathExpr(e.target.value)} className="terminal-input flex-1 px-2.5 py-1 rounded" />
            </div>
          )}

          {tab === 'yaml' && (
            <div className="terminal-panel rounded-lg p-3 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">PASTE_YAML_TO_CONVERT_TO_JSON:</span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const obj = yaml.load(yamlText || outputByTab);
                      setInput(JSON.stringify(obj, null, 2));
                    } catch {
                      // ignore
                    }
                  }}
                  className="terminal-btn-secondary px-2 py-1 rounded cursor-pointer"
                >
                  YAML → INPUT JSON
                </button>
              </div>
              <textarea
                rows={5}
                value={yamlText}
                onChange={(e) => setYamlText(e.target.value)}
                placeholder="Optional YAML to convert back into JSON..."
                className="terminal-input w-full p-2 rounded"
              />
            </div>
          )}

          {tab === 'tree' ? (
            <div className="terminal-panel rounded-lg p-3 max-h-[480px] overflow-auto terminal-scrollbar">
              {parsed.ok ? <TreeNode name="root" value={parsed.data} /> : <div className="font-mono text-xs text-[var(--accent-danger)]">{parsed.error}</div>}
            </div>
          ) : tab === 'table' ? (
            <div className="terminal-panel rounded-lg overflow-auto max-h-[480px] terminal-scrollbar">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
                  <tr>
                    {tableRows.cols.map((c) => (
                      <th key={c} className="px-3 py-2 text-[var(--accent-emerald)]">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {tableRows.rows.slice(0, 200).map((row, idx) => (
                    <tr key={idx}>
                      {tableRows.cols.map((c) => (
                        <td key={c} className="px-3 py-1.5 text-[var(--text-primary)]">{JSON.stringify(row[c])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => void copyToClipboard(outputByTab)} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-xs cursor-pointer"><Copy className="w-3 h-3" /><span>COPY</span></button>
                <button
                  type="button"
                  onClick={() => {
                    const ext = tab === 'csv' ? 'csv' : tab === 'yaml' ? 'yaml' : tab === 'ts' ? 'ts' : tab === 'sql' ? 'sql' : 'json';
                    downloadText(outputByTab, `data.${ext}`);
                  }}
                  className="terminal-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-xs cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>EXPORT</span>
                </button>
              </div>
              <CodeBlock title={`VIEW_${tab.toUpperCase()}`} value={outputByTab} filename={`data.${tab === 'csv' ? 'csv' : 'json'}`} maxHeightClass="max-h-[440px]" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
