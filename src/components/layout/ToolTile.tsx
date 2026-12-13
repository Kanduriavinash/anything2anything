import { Link } from 'react-router-dom';
import { ArrowUpRight, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_MAP } from '../../data/categories';
import type { ToolDefinition } from '../../types/tool';

export function ToolTile({ tool, compact }: { tool: ToolDefinition; compact?: boolean }) {
  const { isFavorite, toggleFavorite, density } = useApp();
  const cat = CATEGORY_MAP[tool.category];
  const fav = isFavorite(tool.slug);
  const isCompact = compact ?? density === 'compact';

  return (
    <div className="group relative terminal-panel rounded-md border border-[var(--border-subtle)] hover:border-[var(--accent-emerald)] transition-all flex flex-col justify-between overflow-hidden">
      <Link
        to={`/tools/${tool.slug}`}
        className={`block flex-1 ${isCompact ? 'p-3' : 'p-4'}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span
            className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border tracking-wider"
            style={{
              borderColor: `${cat.accentHex}55`,
              color: cat.accentHex,
              backgroundColor: `${cat.accentHex}14`,
            }}
          >
            [{cat.code}]
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)] truncate pr-6">
            {tool.subcategory}
          </span>
        </div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-emerald-bright)] transition-colors flex items-center gap-1.5">
          <span className="truncate">{tool.title}</span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-[var(--accent-emerald)]" />
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
          {tool.description}
        </p>
      </Link>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleFavorite(tool.slug);
        }}
        title={fav ? 'Remove from Favorites' : 'Pin to Favorites'}
        className={`absolute top-2.5 right-2.5 p-1 rounded transition ${
          fav
            ? 'text-[var(--accent-amber)]'
            : 'text-[var(--text-muted)] opacity-50 hover:opacity-100 hover:text-[var(--accent-amber)]'
        }`}
      >
        <Star className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}
