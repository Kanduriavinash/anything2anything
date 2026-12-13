import { Link } from 'react-router-dom';
import { Clock, Trash2 } from 'lucide-react';
import { ToolTile } from '../components/layout/ToolTile';
import { useApp } from '../context/AppContext';
import { TOOL_BY_SLUG } from '../data/catalog';

export function RecentPage() {
  const { recent, clearRecent } = useApp();
  const items = recent
    .map((r) => ({ entry: r, tool: TOOL_BY_SLUG[r.slug] }))
    .filter((x) => Boolean(x.tool));

  return (
    <div className="space-y-5">
      <div className="terminal-panel rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-[var(--accent-emerald)]" />
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Recent Workbench History</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Stored strictly in your browser&apos;s localStorage.
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs text-[var(--accent-danger)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>CLEAR_HISTORY</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="terminal-panel rounded-lg p-8 text-center font-mono text-xs text-[var(--text-muted)] space-y-3">
          <p>No tools launched yet in this browser session.</p>
          <Link to="/tools" className="terminal-btn-primary inline-block px-4 py-2 rounded">
            EXPLORE_TOOLS
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {items.map(({ tool }) => (
            <ToolTile key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
