import { useMemo, useState } from 'react';
import { CodeBlock } from '../../components/common/CodeBlock';

type FieldKind = 'uuid' | 'name' | 'email' | 'phone' | 'number' | 'boolean' | 'date' | 'company' | 'ip' | 'color';

export function DataStatsMockEngine({ mode }: { mode: string }) {
  const isMock = mode.startsWith('mock');
  const [tab, setTab] = useState<'stats' | 'mock'>(isMock ? 'mock' : 'stats');

  // Stats
  const [numbersText, setNumbersText] = useState('12, 18, 22, 24, 24, 29, 31, 35, 42, 58, 71');
  const [customPct, setCustomPct] = useState(95);

  // Mock generator
  const [rowCount, setRowCount] = useState(25);
  const [mockFormat, setMockFormat] = useState<'json' | 'csv' | 'sql'>(mode === 'mock-csv' ? 'csv' : 'json');
  const [selectedFields, setSelectedFields] = useState<FieldKind[]>(['uuid', 'name', 'email', 'company', 'number', 'boolean', 'date']);
  const [generatedMock, setGeneratedMock] = useState('');

  const safeCustomPct = Number.isFinite(customPct) ? Math.max(0, Math.min(100, customPct)) : 95;

  const stats = useMemo(() => {
    const nums = numbersText
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (nums.length === 0) return null;
    const n = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = n % 2 === 0 ? (nums[n / 2 - 1] + nums[n / 2]) / 2 : nums[Math.floor(n / 2)];
    const popVar = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
    const sampleVar = n > 1 ? nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
    const pct = (p: number) => {
      const clamped = Math.max(0, Math.min(100, p));
      const idx = (clamped / 100) * (n - 1);
      const lo = Math.floor(idx);
      const hi = Math.ceil(idx);
      return nums[lo] + (nums[hi] - nums[lo]) * (idx - lo);
    };
    return {
      n,
      sum,
      min: nums[0],
      max: nums[n - 1],
      range: nums[n - 1] - nums[0],
      mean,
      median,
      popStd: Math.sqrt(popVar),
      sampleStd: Math.sqrt(sampleVar),
      p25: pct(25),
      p75: pct(75),
      p90: pct(90),
      pCustom: pct(safeCustomPct),
    };
  }, [numbersText, safeCustomPct]);

  const generateMock = () => {
    const firsts = ['Alex', 'Maya', 'Liam', 'Zoe', 'Noah', 'Aria', 'Ethan', 'Elena', 'Kai', 'Nora'];
    const lasts = ['Chen', 'Patel', 'Rivera', 'Kim', 'Vance', 'Sato', 'Brooks', 'Ali', 'Weber', 'Singh'];
    const cos = ['Nebula Labs', 'ByteForge', 'CipherGrid', 'Vertex Systems', 'Helix Cloud', 'Quantum Ops'];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

    const rows = Array.from({ length: Math.min(5000, Math.max(1, rowCount)) }, (_, idx) => {
      const fn = pick(firsts);
      const ln = pick(lasts);
      const obj: Record<string, string | number | boolean> = {};
      if (selectedFields.includes('uuid')) obj.id = crypto.randomUUID();
      if (selectedFields.includes('name')) obj.full_name = `${fn} ${ln}`;
      if (selectedFields.includes('email')) obj.email = `${fn.toLowerCase()}.${ln.toLowerCase()}${idx}@example.local`;
      if (selectedFields.includes('phone')) obj.phone = `+1-555-${String(100 + (idx % 899)).padStart(3, '0')}-${String(1000 + Math.floor(Math.random() * 8999))}`;
      if (selectedFields.includes('company')) obj.company = pick(cos);
      if (selectedFields.includes('number')) obj.score = Math.floor(Math.random() * 1000);
      if (selectedFields.includes('boolean')) obj.active = Math.random() > 0.3;
      if (selectedFields.includes('date')) obj.created_at = new Date(Date.now() - Math.floor(Math.random() * 1e10)).toISOString().slice(0, 10);
      if (selectedFields.includes('ip')) obj.ip = `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 254) + 1}`;
      if (selectedFields.includes('color')) obj.color = `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
      return obj;
    });

    if (mockFormat === 'json') {
      setGeneratedMock(JSON.stringify(rows, null, 2));
    } else if (mockFormat === 'csv') {
      const keys = Object.keys(rows[0] ?? {});
      const lines = [keys.join(','), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k])).join(','))];
      setGeneratedMock(lines.join('\n'));
    } else {
      const keys = Object.keys(rows[0] ?? {});
      if (keys.length === 0) {
        setGeneratedMock('-- Select at least one field to generate SQL INSERT statements.');
        return;
      }
      const sql = rows
        .map((r) => {
          const vals = keys.map((k) => {
            const v = r[k];
            if (typeof v === 'number' && Number.isFinite(v)) return String(v);
            if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
            return `'${String(v).replace(/'/g, "''")}'`;
          });
          return `INSERT INTO mock_users (${keys.join(', ')}) VALUES (${vals.join(', ')});`;
        })
        .join('\n');
      setGeneratedMock(sql);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 p-2 terminal-panel rounded-lg font-mono text-xs">
        <button type="button" onClick={() => setTab('stats')} className={`px-3 py-1.5 rounded border cursor-pointer ${tab === 'stats' ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'}`}>
          Statistics &amp; percentiles
        </button>
        <button type="button" onClick={() => setTab('mock')} className={`px-3 py-1.5 rounded border cursor-pointer ${tab === 'mock' ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]' : 'border-[var(--border-subtle)]'}`}>
          Mock data generator
        </button>
      </div>

      {tab === 'stats' && (
        <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
          <textarea rows={4} value={numbersText} onChange={(e) => setNumbersText(e.target.value)} className="terminal-input w-full p-3 rounded" placeholder="Paste comma or space separated numbers..." />
          <label className="flex items-center gap-2">
            <span>Custom percentile (P{safeCustomPct}):</span>
            <input type="number" min={0} max={100} value={customPct} onChange={(e) => setCustomPct(Number(e.target.value))} className="terminal-input w-20 px-2 py-1 rounded" />
          </label>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['COUNT (n)', stats.n],
                ['SUM', stats.sum.toFixed(4)],
                ['MEAN', stats.mean.toFixed(4)],
                ['MEDIAN (P50)', stats.median.toFixed(4)],
                ['STD DEV (Sample)', stats.sampleStd.toFixed(4)],
                ['STD DEV (Pop)', stats.popStd.toFixed(4)],
                ['MIN / MAX', `${stats.min} / ${stats.max}`],
                [`P25 / P75 / P${safeCustomPct}`, `${stats.p25.toFixed(2)} / ${stats.p75.toFixed(2)} / ${stats.pCustom.toFixed(2)}`],
              ].map(([k, v]) => (
                <div key={String(k)} className="terminal-elevated p-3 rounded">
                  <div className="text-[10px] text-[var(--text-muted)]">{k}</div>
                  <div className="text-sm font-bold text-[var(--accent-emerald-bright)] mt-1">{v}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'mock' && (
        <div className="space-y-4">
          <div className="terminal-panel rounded-lg p-4 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label>ROWS: <input type="number" min={1} max={5000} value={rowCount} onChange={(e) => setRowCount(Number(e.target.value))} className="terminal-input w-24 px-2 py-1 rounded" /></label>
              <select value={mockFormat} onChange={(e) => setMockFormat(e.target.value as typeof mockFormat)} className="terminal-input px-2.5 py-1 rounded">
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
                <option value="sql">SQL INSERT</option>
              </select>
              <button type="button" onClick={generateMock} className="terminal-btn-primary px-4 py-1.5 rounded cursor-pointer">
                Generate dataset
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['uuid', 'name', 'email', 'phone', 'company', 'number', 'boolean', 'date', 'ip', 'color'] as FieldKind[]).map((f) => (
                <label key={f} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedFields.includes(f)}
                    onChange={() =>
                      setSelectedFields((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))
                    }
                  />
                  <span>{f}</span>
                </label>
              ))}
            </div>
          </div>
          <CodeBlock title="Sample data" value={generatedMock} filename={`mock.${mockFormat}`} />
        </div>
      )}
    </div>
  );
}
