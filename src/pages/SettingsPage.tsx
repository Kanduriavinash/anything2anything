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
      <div className="terminal-panel rounded-lg p-5 flex items-center gap-3">
        <Settings className="w-5 h-5 text-[var(--accent-emerald)]" />
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Workbench Settings &amp; Local Storage</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Customize appearance, density, and inspect or wipe browser-local data.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] font-mono text-xs text-[var(--accent-emerald-bright)]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <div className="text-[var(--accent-emerald)]">APPEARANCE_THEME</div>
          <div className="grid grid-cols-3 gap-2">
            {(['dark', 'light', 'system'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTheme(m)}
                className={`py-2 rounded border uppercase cursor-pointer ${
                  theme === m
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="terminal-panel rounded-lg p-4 space-y-3">
          <div className="text-[var(--accent-emerald)]">TILE_DENSITY</div>
          <div className="grid grid-cols-2 gap-2">
            {(['compact', 'comfortable'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={`py-2 rounded border uppercase cursor-pointer ${
                  density === d
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="terminal-panel rounded-lg p-4 space-y-4 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[var(--accent-emerald)]">
            <HardDrive className="w-4 h-4" />
            <span>LOCALSTORAGE_INSPECTOR ({stats.keyCount} keys · {formatBytes(stats.totalBytes)})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                clearRecent();
                refreshStats();
                setNotice('Cleared recent tool history.');
              }}
              className="terminal-btn-secondary px-3 py-1.5 rounded cursor-pointer"
            >
              CLEAR_RECENT
            </button>
            <button
              type="button"
              onClick={async () => {
                await wipeAllLocalData();
                refreshStats();
                setNotice('Erased all anything2anything localStorage and IndexedDB data.');
              }}
              className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[var(--accent-danger)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ERASE_ALL_LOCAL_DATA</span>
            </button>
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded divide-y divide-[var(--border-subtle)]">
          {stats.keys.length === 0 ? (
            <div className="p-4 text-[var(--text-muted)]">No keys currently stored in localStorage.</div>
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
