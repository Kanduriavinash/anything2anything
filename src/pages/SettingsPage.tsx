import { useState } from 'react';
import { HardDrive, Settings, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBytes } from '../utils/download';
import { getLocalStorageStats } from '../utils/storage';

export function SettingsPage() {
  const { theme, setTheme, density, setDensity, clearRecent, wipeAllLocalData } = useApp();
  const [stats, setStats] = useState(() => getLocalStorageStats());
  const [notice, setNotice] = useState('');

  const refreshStats = () => setStats(getLocalStorageStats());

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="terminal-panel rounded-xl p-5 flex items-center gap-3">
        <Settings className="w-5 h-5 text-[var(--accent-emerald)]" />
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Settings &amp; local storage</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Choose your theme, card spacing, and inspect or clear data saved in your browser.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg border border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-dim)] text-xs font-medium text-[var(--accent-emerald-bright)]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="terminal-panel rounded-xl p-4 space-y-3">
          <div className="font-semibold text-[var(--text-primary)]">Theme</div>
          <div className="grid grid-cols-3 gap-2 font-medium">
            {(['light', 'dark', 'system'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTheme(m)}
                className={`py-2 rounded-md border capitalize cursor-pointer ${
                  theme === m
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                    : 'terminal-btn-secondary'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="terminal-panel rounded-xl p-4 space-y-3">
          <div className="font-semibold text-[var(--text-primary)]">Card spacing</div>
          <div className="grid grid-cols-2 gap-2 font-medium">
            {(['compact', 'comfortable'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={`py-2 rounded-md border capitalize cursor-pointer ${
                  density === d
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                    : 'terminal-btn-secondary'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="terminal-panel rounded-xl p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <HardDrive className="w-4 h-4 text-[var(--accent-emerald)]" />
            <span>Saved browser data ({stats.keyCount} keys · {formatBytes(stats.totalBytes)})</span>
          </div>
          <div className="flex flex-wrap gap-2 font-medium">
            <button
              type="button"
              onClick={() => {
                clearRecent();
                refreshStats();
                setNotice('Cleared recent tool history.');
              }}
              className="terminal-btn-secondary px-3 py-1.5 rounded-md cursor-pointer"
            >
              Clear recent
            </button>
            <button
              type="button"
              onClick={async () => {
                await wipeAllLocalData();
                refreshStats();
                setNotice('Cleared all anything2anything data from your browser.');
              }}
              className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[var(--accent-danger)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all data</span>
            </button>
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
          {stats.keys.length === 0 ? (
            <div className="p-4 text-[var(--text-muted)] font-sans text-xs">Nothing is currently saved in localStorage.</div>
          ) : (
            stats.keys.map((k) => (
              <div key={k.key} className="px-3 py-2 flex justify-between">
                <span>{k.key}</span>
                <span className="text-[var(--text-secondary)]">{formatBytes(k.bytes)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
