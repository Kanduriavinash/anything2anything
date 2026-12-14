import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ToolTile } from '../components/layout/ToolTile';
import { CATEGORY_MAP } from '../data/categories';
import { getToolsForCategory } from '../data/catalog';
import type { CategoryId } from '../types/tool';

export function CategoryPage({ categoryId }: { categoryId: CategoryId }) {
  const cat = CATEGORY_MAP[categoryId];
  const allTools = useMemo(() => getToolsForCategory(categoryId), [categoryId]);
  const [filter, setFilter] = useState('');
  const [subFilter, setSubFilter] = useState<string>('ALL');
  const [sortMode, setSortMode] = useState<'recommended' | 'az'>('recommended');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let list = allTools.filter((t) => {
      if (subFilter !== 'ALL' && t.subcategory !== subFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.slug.includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q))
      );
    });
    if (sortMode === 'az') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [allTools, filter, subFilter, sortMode]);

  return (
    <div className="space-y-6">
      {/* Category Header */}
      <div className="terminal-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs">
          <div className="flex items-center gap-2">
            <Link to="/" className="text-[var(--text-muted)] hover:text-[var(--accent-emerald)]">
              Home
            </Link>
            <span className="text-[var(--text-muted)]">/</span>
            <span className="font-medium" style={{ color: cat.accentHex }}>{cat.name}</span>
          </div>
          <span className="font-medium text-[var(--accent-emerald)]">{allTools.length} tools</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">{cat.name} tools</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{cat.shortDesc}</p>

        {/* Subcategory Chips */}
        <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSubFilter('ALL')}
            className={`px-2.5 py-1 rounded-md border cursor-pointer font-medium ${
              subFilter === 'ALL'
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            All ({allTools.length})
          </button>
          {cat.subcategories.map((sub) => {
            const count = allTools.filter((t) => t.subcategory === sub).length;
            if (count === 0) return null;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSubFilter(sub)}
                className={`px-2.5 py-1 rounded-md border cursor-pointer font-medium ${
                  subFilter === sub
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {sub} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="terminal-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-56">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={`Search ${cat.name.toLowerCase()} tools...`}
            className="terminal-input w-full pl-9 pr-3 py-1.5 rounded-md"
          />
        </div>
        <div className="flex items-center gap-1.5 font-medium">
          <button
            type="button"
            onClick={() => setSortMode('recommended')}
            className={`px-2.5 py-1.5 rounded-md border cursor-pointer ${
              sortMode === 'recommended'
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                : 'terminal-btn-secondary'
            }`}
          >
            Recommended
          </button>
          <button
            type="button"
            onClick={() => setSortMode('az')}
            className={`px-2.5 py-1.5 rounded border cursor-pointer ${
              sortMode === 'az'
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'terminal-btn-secondary'
            }`}
          >
            A–Z
          </button>
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((tool) => (
          <ToolTile key={tool.slug} tool={tool} />
        ))}
      </div>
    </div>
  );
}
