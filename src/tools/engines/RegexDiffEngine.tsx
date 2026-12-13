import { useMemo, useState } from 'react';
import { CodeBlock } from '../../components/common/CodeBlock';

const PRESETS = [
  { name: 'Email', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}' },
  { name: 'URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*' },
  { name: 'ISO Date', pattern: '\\b\\d{4}-\\d{2}-\\d{2}\\b' },
  { name: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b' },
  { name: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
  { name: 'UUID', pattern: '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' },
];

type DiffRow = { type: 'same' | 'add' | 'del'; text: string };

function computeLineDiff(aText: string, bText: string): DiffRow[] {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ type: 'same', text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'del', text: a[i] });
      i += 1;
    } else {
      rows.push({ type: 'add', text: b[j] });
      j += 1;
    }
  }
  while (i < m) rows.push({ type: 'del', text: a[i++] });
  while (j < n) rows.push({ type: 'add', text: b[j++] });
  return rows;
}

export function RegexDiffEngine({ mode }: { mode: string }) {
  const isDiff = mode.includes('diff');
  const [tab, setTab] = useState<'regex' | 'diff'>(isDiff ? 'diff' : 'regex');

  // Regex
  const [pattern, setPattern] = useState(PRESETS[0].pattern);
  const [flags, setFlags] = useState('g');
  const [sampleText, setSampleText] = useState(
    'Contact support@anything2anything.local or admin@example.org on 2026-12-13. Color #10b981, host 192.168.1.10.'
  );
  const [replaceExpr, setReplaceExpr] = useState('[REDACTED]');

  // Diff
  const [leftText, setLeftText] = useState('const mode = "cloud";\nconst uploadBytes = 1048576;\nconsole.log("uploading");');
  const [rightText, setRightText] = useState('const mode = "local";\nconst uploadBytes = 0;\nconst engine = "WebCrypto";\nconsole.log("local ready");');

  const regexEval = useMemo(() => {
    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`;
      const re = new RegExp(pattern, safeFlags);
      const matches = Array.from(sampleText.matchAll(re)).slice(0, 200);
      const replaced = mode === 'regex-split'
        ? sampleText.split(new RegExp(pattern, flags.replace('g', ''))).join('\n')
        : mode === 'regex-escape'
          ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          : sampleText.replace(re, replaceExpr);
      return { ok: true as const, matches, replaced, error: null };
    } catch (err) {
      return { ok: false as const, matches: [], replaced: '', error: err instanceof Error ? err.message : 'Invalid regex' };
    }
  }, [pattern, flags, sampleText, replaceExpr, mode]);

  const highlightedParts = useMemo(() => {
    if (!regexEval.ok || regexEval.matches.length === 0) return [{ text: sampleText, hit: false }];
    const out: Array<{ text: string; hit: boolean }> = [];
    let cursor = 0;
    for (const m of regexEval.matches) {
      const idx = m.index ?? 0;
      if (idx > cursor) out.push({ text: sampleText.slice(cursor, idx), hit: false });
      const val = m[0];
      if (val.length > 0) out.push({ text: val, hit: true });
      cursor = idx + val.length;
    }
    if (cursor < sampleText.length) out.push({ text: sampleText.slice(cursor), hit: false });
    return out;
  }, [regexEval, sampleText]);

  const diffRows = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 p-2 terminal-panel rounded-lg font-mono text-xs">
        <button type="button" onClick={() => setTab('regex')} className={`px-3 py-1.5 rounded border cursor-pointer ${tab === 'regex' ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'}`}>
          REGEX_LAB
        </button>
        <button type="button" onClick={() => setTab('diff')} className={`px-3 py-1.5 rounded border cursor-pointer ${tab === 'diff' ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'}`}>
          DIFF_CHECKER
        </button>
      </div>

      {tab === 'regex' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="terminal-panel rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button key={p.name} type="button" onClick={() => setPattern(p.pattern)} className="terminal-btn-secondary px-2 py-1 rounded text-[11px] cursor-pointer">
                  {p.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="Regex pattern..." className="terminal-input flex-1 min-w-64 px-3 py-2 rounded" />
              <input value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="Flags (gimsu)" className="terminal-input w-24 px-2.5 py-2 rounded" />
            </div>
            <textarea rows={5} value={sampleText} onChange={(e) => setSampleText(e.target.value)} className="terminal-input w-full p-3 rounded" />
            <input value={replaceExpr} onChange={(e) => setReplaceExpr(e.target.value)} placeholder="Replacement string ($1, $2...)" className="terminal-input w-full px-3 py-1.5 rounded" />
          </div>

          {!regexEval.ok ? (
            <div className="p-3 rounded border border-[var(--accent-danger)] text-[var(--accent-danger)]">{regexEval.error}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="terminal-panel rounded-lg p-4 space-y-2">
                <div className="text-[var(--accent-emerald)]">MATCH_HIGHLIGHTS ({regexEval.matches.length})</div>
                <div className="p-3 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] whitespace-pre-wrap leading-relaxed">
                  {highlightedParts.map((part, i) =>
                    part.hit ? (
                      <mark key={i} className="bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] px-0.5 rounded border border-[var(--accent-emerald)]">
                        {part.text}
                      </mark>
                    ) : (
                      <span key={i}>{part.text}</span>
                    )
                  )}
                </div>
              </div>
              <CodeBlock
                title={mode === 'regex-extract' ? 'EXTRACTED_MATCHES' : mode === 'regex-split' ? 'SPLIT_TOKENS' : 'REPLACE_/_OUTPUT'}
                value={
                  mode === 'regex-extract'
                    ? regexEval.matches.map((m) => m[0]).join('\n')
                    : regexEval.replaced
                }
                filename="regex-output.txt"
              />
            </div>
          )}
        </div>
      )}

      {tab === 'diff' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="terminal-panel rounded-lg overflow-hidden">
              <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">ORIGINAL_A</div>
              <textarea rows={8} value={leftText} onChange={(e) => setLeftText(e.target.value)} className="terminal-input w-full p-3 border-0" />
            </div>
            <div className="terminal-panel rounded-lg overflow-hidden">
              <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">MODIFIED_B</div>
              <textarea rows={8} value={rightText} onChange={(e) => setRightText(e.target.value)} className="terminal-input w-full p-3 border-0" />
            </div>
          </div>

          <div className="terminal-panel rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex justify-between">
              <span>UNIFIED_DIFF</span>
              <span>
                <span className="text-[var(--accent-emerald)]">+{diffRows.filter((r) => r.type === 'add').length}</span>{' '}
                <span className="text-[var(--accent-danger)]">-{diffRows.filter((r) => r.type === 'del').length}</span>
              </span>
            </div>
            <div className="p-2 bg-[var(--bg-input)] max-h-96 overflow-auto terminal-scrollbar space-y-0.5">
              {diffRows.map((row, idx) => (
                <div
                  key={idx}
                  className={`px-2 py-0.5 rounded whitespace-pre-wrap ${
                    row.type === 'add'
                      ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)]'
                      : row.type === 'del'
                        ? 'bg-[var(--accent-danger)]/15 text-[var(--accent-danger)]'
                        : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {row.type === 'add' ? '+ ' : row.type === 'del' ? '- ' : '  '}
                  {row.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
