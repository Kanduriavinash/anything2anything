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
      <div className="terminal-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-[var(--accent-emerald)]" />
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Recently used</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Saved only in your browser&apos;s local storage.
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            className="terminal-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[var(--accent-danger)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear history</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="terminal-panel rounded-xl p-8 text-center text-sm text-[var(--text-muted)] space-y-3">
          <p>No tools opened yet.</p>
          <Link to="/tools" className="terminal-btn-primary inline-block px-4 py-2 rounded-lg text-xs">
            Explore tools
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
