import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { ToolTile } from '../components/layout/ToolTile';
import { useApp } from '../context/AppContext';
import { TOOL_BY_SLUG } from '../data/catalog';

export function FavoritesPage() {
  const { favorites } = useApp();
  const tools = favorites.map((s) => TOOL_BY_SLUG[s]).filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="terminal-panel rounded-lg p-5 flex items-center gap-3">
        <Star className="w-5 h-5 text-[var(--accent-amber)] fill-current" />
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Pinned Favorites ({tools.length})</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Pin any tool using the ★ icon for instant one-click access.
          </p>
        </div>
      </div>

      {tools.length === 0 ? (
        <div className="terminal-panel rounded-lg p-8 text-center font-mono text-xs text-[var(--text-muted)] space-y-3">
          <p>No pinned favorite tools yet.</p>
          <Link to="/tools" className="terminal-btn-primary inline-block px-4 py-2 rounded">
            BROWSE_TOOLS
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {tools.map((tool) => (
            <ToolTile key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
