import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ToolTile } from '../components/layout/ToolTile';
import { CATEGORIES } from '../data/categories';
import { getCategoryCounts, searchTools, TOOL_CATALOG } from '../data/catalog';

const COUNTS = getCategoryCounts();

export function DirectoryPage() {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('all');

  const results = useMemo(() => {
    const base = query.trim() ? searchTools(query, 200) : TOOL_CATALOG;
    return activeCat === 'all' ? base : base.filter((t) => t.category === activeCat);
  }, [query, activeCat]);

  return (
    <div className="space-y-6">
      <div className="terminal-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              All tools ({TOOL_CATALOG.length})
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Every tool runs right in your browser without uploading files.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all tools..."
              className="terminal-input w-full pl-9 pr-3 py-2 rounded-md text-xs"
            />
          </div>
        </div>

        {/* Category Summary */}
        <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Category</th>
                <th className="px-3 py-2 font-semibold">Tools</th>
                <th className="px-3 py-2 font-semibold">What&apos;s inside</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {CATEGORIES.map((c) => (
                <tr key={c.id} className="hover:bg-[var(--bg-hover)]/60">
                  <td className="px-3 py-2">
                    <Link to={`/${c.id}`} className="inline-flex items-center gap-2 text-[var(--text-primary)] hover:text-[var(--accent-emerald)] font-semibold">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.accentHex }} />
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 font-medium text-[var(--accent-emerald)]">{COUNTS[c.id]}</td>
                  <td className="px-3 py-2 text-[var(--text-secondary)]">{c.shortDesc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`px-2.5 py-1 rounded-md border cursor-pointer font-medium ${
              activeCat === 'all'
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            All ({TOOL_CATALOG.length})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCat(c.id)}
              className={`px-2.5 py-1 rounded-md border cursor-pointer font-medium ${
                activeCat === c.id
                  ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/40'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {results.map((tool) => (
          <ToolTile key={tool.slug} tool={tool} />
        ))}
      </div>
    </div>
  );
}
