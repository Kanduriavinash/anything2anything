import { useEffect, useMemo, useState } from 'react';
import * as yaml from 'js-yaml';
import { ChevronDown, ChevronRight, Copy, Download, Sparkles } from 'lucide-react';
import { CodeBlock } from '../../components/common/CodeBlock';
import { copyToClipboard, downloadText } from '../../utils/download';
import {
  flattenObjectSafe,
  prettyPrintJsonPreserveTokens,
  scanJsonTokens,
  unflattenObjectSafe,
} from '../../utils/jsonTools';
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

function flattenForDisplay(val: unknown): Record<string, unknown> {
  const res = flattenObjectSafe(val);
  if (res.ok) return res.data;
  return { _flattenError: res.error };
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
    item && typeof item === 'object' ? flattenForDisplay(item) : { value: item }
  );
  const cols = Array.from(new Set(objs.flatMap((o) => Object.keys(o))));
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [
    cols.map(esc).join(','),
    ...objs.map((o) => cols.map((c) => esc(Object.prototype.hasOwnProperty.call(o, c) ? o[c] : '')).join(',')),
  ].join('\n');
}

function quoteSqlIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function jsonToSql(val: unknown, table = 'records'): string {
  const arr = Array.isArray(val) ? val : [val];
  const objs = arr.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object' && !Array.isArray(x)));
  if (objs.length === 0) return '-- Input must contain an object or array of objects';
  const cols = Array.from(new Set(objs.flatMap((o) => Object.keys(o))));
  if (cols.length === 0) return '-- Objects contain no columns';
  const quotedCols = cols.map(quoteSqlIdent);
  const ddl = `CREATE TABLE ${quoteSqlIdent(table)} (\n${quotedCols.map((c) => `  ${c} TEXT`).join(',\n')}\n);`;
  const inserts = objs.map((o) => {
    const vals = cols.map((c) => {
      if (!Object.prototype.hasOwnProperty.call(o, c)) return 'NULL';
      const v = o[c];
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      return `'${String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/'/g, "''")}'`;
    });
    return `INSERT INTO ${quoteSqlIdent(table)} (${quotedCols.join(', ')}) VALUES (${vals.join(', ')});`;
  });
  return `${ddl}\n\n${inserts.join('\n')}`;
}

function evalJsonPath(data: unknown, expr: string): unknown {
  const clean = expr.trim().replace(/^\$\.?/, '');
  if (!clean) return data;
  const parts = clean.split('.').filter(Boolean);
  let current: unknown[] = [data];
  for (const part of parts) {
    const brackets = Array.from(part.matchAll(/\[(\*|\d+)\]/g));
    const key = brackets.length > 0 ? part.slice(0, part.indexOf('[')) : part;
    let next: unknown[] = current;
    if (key) {
      const keyed: unknown[] = [];
      for (const item of next) {
        if (item && typeof item === 'object' && Object.prototype.hasOwnProperty.call(item, key)) {
          keyed.push((item as Record<string, unknown>)[key]);
        }
      }
      next = keyed;
    }
    for (const bm of brackets) {
      const idx = bm[1];
      const expanded: unknown[] = [];
      for (const target of next) {
        if (Array.isArray(target)) {
          if (idx === '*') {
            for (let k = 0; k < target.length; k += 1) expanded.push(target[k]);
          } else {
            const n = Number(idx);
            if (n >= 0 && n < target.length) expanded.push(target[n]);
          }
        }
      }
      next = expanded;
    }
    current = next;
  }
  return current.length === 1 ? current[0] : current;
}

function unescapeJsonString(raw: string): string {
  try {
    const parsedVal: unknown = JSON.parse(raw);
    if (typeof parsedVal === 'string') return parsedVal;
  } catch {
    // Fall through to escape-sequence decoding
  }
  return raw.replace(/\\(u[0-9a-fA-F]{4}|["\\/bfnrt])/g, (full, esc: string) => {
    if (esc.startsWith('u')) return String.fromCharCode(parseInt(esc.slice(1), 16));
    switch (esc) {
      case '"': return '"';
      case '\\': return '\\';
      case '/': return '/';
      case 'b': return '\b';
      case 'f': return '\f';
      case 'n': return '\n';
      case 'r': return '\r';
      case 't': return '\t';
      default: return full;
    }
  });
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
  const [actionError, setActionError] = useState('');

  useTextHandoff((txt) => {
    setInput(txt);
  });

  useEffect(() => {
    setTab(tabForMode(mode));
    if (mode === 'sort-keys') setSortKeys(true);
  }, [mode]);

  const parsed = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return { ok: false as const, error: 'Empty buffer', data: null, tokenData: null };
    try {
      let data: unknown;
      let tokenData: ReturnType<typeof scanJsonTokens> | null = null;
      if (jsonl) {
        data = trimmed
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => JSON.parse(line));
      } else if (mode === 'validator') {
        data = JSON.parse(trimmed);
        tokenData = scanJsonTokens(trimmed);
      } else if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
        data = JSON.parse(trimmed);
        tokenData = scanJsonTokens(trimmed);
      } else {
        data = yaml.load(trimmed);
      }
      if (sortKeys) data = sortKeysDeep(data);
      return { ok: true as const, error: null, data, tokenData };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid JSON/YAML', data: null, tokenData: null };
    }
  }, [input, jsonl, sortKeys, mode]);

  const spaceArg = indent === 'tab' ? '\t' : Number(indent);
  const warnings = useMemo(() => {
    if (!parsed.ok || !parsed.tokenData) return { duplicateKeys: [] as Array<{ key: string; path: string }>, unsafeIntegers: [] as string[] };
    return parsed.tokenData.report;
  }, [parsed]);
  const hasWarnings = warnings.duplicateKeys.length > 0 || warnings.unsafeIntegers.length > 0;

  const outputByTab = useMemo(() => {
    if (!parsed.ok) return `Parse error: ${parsed.error}`;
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
          const aFlat = flattenForDisplay(sortKeysDeep(d));
          const bFlat = flattenForDisplay(sortKeysDeep(b));
          const keys = Array.from(new Set([...Object.keys(aFlat), ...Object.keys(bFlat)])).sort();
          const lines = keys
            .filter((k) => JSON.stringify(aFlat[k]) !== JSON.stringify(bFlat[k]))
            .map((k) => `${k}:\n  - A: ${JSON.stringify(aFlat[k])}\n  + B: ${JSON.stringify(bFlat[k])}`);
          return lines.length > 0 ? lines.join('\n') : 'No structural differences found.';
        } catch (err) {
          return `Compare JSON Error: ${err instanceof Error ? err.message : 'Invalid JSON B'}`;
        }
      }
      default:
        if (mode === 'flatten') {
          const res = flattenObjectSafe(d);
          return res.ok ? JSON.stringify(res.data, null, spaceArg) : `Flatten error: ${res.error}`;
        }
        if (mode === 'unflatten' && d && typeof d === 'object' && !Array.isArray(d)) {
          return JSON.stringify(unflattenObjectSafe(d as Record<string, unknown>), null, spaceArg);
        }
        if (mode === 'escape') return JSON.stringify(JSON.stringify(d, null, spaceArg));
        if (mode === 'unescape') return typeof d === 'string' ? d : JSON.stringify(d, null, spaceArg);
        if (mode === 'minifier') {
          return parsed.tokenData ? parsed.tokenData.minified : JSON.stringify(d);
        }
        if (!sortKeys && !jsonl && parsed.tokenData) {
          return prettyPrintJsonPreserveTokens(input.trim(), spaceArg);
        }
        return JSON.stringify(d, null, spaceArg);
    }
  }, [parsed, tab, spaceArg, jsonPathExpr, compareInput, mode, sortKeys, jsonl, input]);

  const tableRows = useMemo(() => {
    if (!parsed.ok) return { cols: [] as string[], rows: [] as Record<string, unknown>[] };
    const arr = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
    const objs: Array<Record<string, unknown>> = arr.map((x) =>
      x && typeof x === 'object' ? flattenForDisplay(x) : { value: x }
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
            <span>Open file</span>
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
          <button type="button" onClick={() => { setActionError(''); setInput(SAMPLE_JSON); }} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded cursor-pointer">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Sample</span>
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => {
              if (!parsed.ok) return;
              setActionError('');
              if (jsonl && Array.isArray(parsed.data)) {
                setInput(parsed.data.map((row) => JSON.stringify(row)).join('\n'));
              } else if (!sortKeys && !jsonl && parsed.tokenData) {
                setInput(prettyPrintJsonPreserveTokens(input.trim(), spaceArg));
              } else {
                setInput(JSON.stringify(parsed.data, null, spaceArg));
              }
            }}
            className="terminal-btn-primary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Beautify
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => {
              if (!parsed.ok) return;
              setActionError('');
              if (jsonl && Array.isArray(parsed.data)) {
                setInput(parsed.data.map((row) => JSON.stringify(row)).join('\n'));
              } else {
                setInput(parsed.tokenData ? parsed.tokenData.minified : JSON.stringify(parsed.data));
              }
            }}
            className="terminal-btn-secondary px-2.5 py-1.5 rounded cursor-pointer"
          >
            Minify
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => {
              if (!parsed.ok) return;
              const res = flattenObjectSafe(parsed.data);
              if (!res.ok) {
                setActionError(res.error);
                return;
              }
              setActionError('');
              setInput(JSON.stringify(res.data, null, 2));
            }}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            Flatten
          </button>
          <button
            type="button"
            disabled={!parsed.ok}
            onClick={() => {
              if (parsed.ok && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
                setActionError('');
                setInput(JSON.stringify(unflattenObjectSafe(parsed.data as Record<string, unknown>), null, 2));
              }
            }}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            Unflatten
          </button>
          <button
            type="button"
            onClick={() => {
              setActionError('');
              if (mode === 'unescape') {
                setInput(unescapeJsonString(input));
              } else {
                setInput(JSON.stringify(input));
              }
            }}
            className="terminal-btn-secondary px-2 py-1.5 rounded cursor-pointer"
          >
            {mode === 'unescape' ? 'Unescape' : 'Escape string'}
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
          <span className={`px-2 py-0.5 rounded border ${
            !parsed.ok
              ? 'border-[var(--accent-danger)] text-[var(--accent-danger)]'
              : hasWarnings
                ? 'border-[var(--accent-amber)] text-[var(--accent-amber)]'
                : 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
          }`}>
            {!parsed.ok ? 'Invalid' : hasWarnings ? 'Valid (warnings)' : 'Valid'} · {byteLen} B
          </span>
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-lg border border-[var(--accent-danger)] bg-rose-500/10 text-xs text-[var(--accent-danger)]">
          {actionError}
        </div>
      )}

      {parsed.ok && hasWarnings && (
        <div className="p-3 rounded-lg border border-[var(--accent-amber)] bg-[var(--accent-amber-dim)] text-xs text-[var(--accent-amber)] space-y-1">
          {warnings.duplicateKeys.length > 0 && (
            <div>
              <strong>Duplicate object key{warnings.duplicateKeys.length > 1 ? 's' : ''} found:</strong>{' '}
              {Array.from(new Set(warnings.duplicateKeys.map((d) => `"${d.key}"`))).join(', ')} — preserved verbatim in Raw/Minify output, though standard parsers overwrite earlier duplicates.
            </div>
          )}
          {warnings.unsafeIntegers.length > 0 && (
            <div>
              <strong>Large integer{warnings.unsafeIntegers.length > 1 ? 's' : ''} beyond safe JS precision (2^53−1):</strong>{' '}
              {Array.from(new Set(warnings.unsafeIntegers)).join(', ')} — exact digits are preserved when minifying/beautifying without key sorting.
            </div>
          )}
        </div>
      )}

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
              Input (JSON / YAML / JSONL)
            </div>
            <textarea
              rows={18}
              value={input}
              onChange={(e) => { setActionError(''); setInput(e.target.value); }}
              spellCheck={false}
              className="terminal-input w-full p-3 font-mono text-xs border-0 focus:ring-0"
            />
          </div>
          {tab === 'diff' && (
            <div className="terminal-panel rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] font-mono text-xs text-[var(--accent-amber)]">
                Compare JSON (B)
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
                <span className="text-[var(--text-secondary)]">Paste YAML to convert to JSON:</span>
                <button
                  type="button"
                  onClick={() => {
                    const source = yamlText.trim() ? yamlText : parsed.ok ? outputByTab : '';
                    if (!source) {
                      setActionError('Paste valid YAML into the YAML box first.');
                      return;
                    }
                    try {
                      const obj = yaml.load(source);
                      setActionError('');
                      setInput(JSON.stringify(obj, null, 2));
                    } catch (err) {
                      setActionError(`YAML error: ${err instanceof Error ? err.message : 'Invalid YAML'}`);
                    }
                  }}
                  className="terminal-btn-secondary px-2 py-1 rounded cursor-pointer"
                >
                  YAML → Input JSON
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
                <button type="button" onClick={() => void copyToClipboard(outputByTab)} className="terminal-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer"><Copy className="w-3 h-3" /><span>Copy</span></button>
                <button
                  type="button"
                  onClick={() => {
                    const ext = tab === 'csv' ? 'csv' : tab === 'yaml' ? 'yaml' : tab === 'ts' ? 'ts' : tab === 'sql' ? 'sql' : 'json';
                    downloadText(outputByTab, `data.${ext}`);
                  }}
                  className="terminal-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Export</span>
                </button>
              </div>
              <CodeBlock
                title={`Output (${tab.toUpperCase()})`}
                value={outputByTab}
                filename={`data.${tab === 'csv' ? 'csv' : tab === 'yaml' ? 'yaml' : tab === 'ts' ? 'ts' : tab === 'sql' ? 'sql' : 'json'}`}
                maxHeightClass="max-h-[440px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
