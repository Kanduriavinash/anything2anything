import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Star, Terminal, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORIES, CATEGORY_MAP } from '../../data/categories';
import { searchTools, TOOL_CATALOG } from '../../data/catalog';
import type { CategoryId } from '../../types/tool';

export function CommandPalette() {
  const { commandOpen, setCommandOpen, isFavorite, recent } = useApp();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<CategoryId | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  const results = useMemo(() => {
    const base = query.trim()
      ? searchTools(query, 80)
      : TOOL_CATALOG.filter((t) => catFilter === 'all' || t.category === catFilter).slice(0, 40);
    const filtered = catFilter === 'all' ? base : base.filter((t) => t.category === catFilter);
    return filtered.slice(0, 30);
  }, [query, catFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, catFilter]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        navigate(`/tools/${results[activeIndex].slug}`);
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, results, activeIndex, navigate, setCommandOpen]);

  if (!commandOpen) return null;

  const recentSet = new Set(recent.map((r) => r.slug));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm pt-14 px-4"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="terminal-panel w-full max-w-3xl rounded-lg overflow-hidden border border-[var(--border-strong)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-input)]">
          <Terminal className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
          <span className="font-mono text-xs text-[var(--accent-emerald)] shrink-0">a2a://</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 550+ tools, extensions (webp, dxf, pdf, jwt), or operations..."
            className="w-full bg-transparent text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1.5 py-0.5 border border-[var(--border-subtle)] rounded"
            >
              CLR
            </button>
          )}
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[var(--border-subtle)] overflow-x-auto terminal-scrollbar">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-2 py-0.5 rounded font-mono text-[11px] shrink-0 border transition ${
              catFilter === 'all'
                ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            ALL
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`px-2 py-0.5 rounded font-mono text-[11px] shrink-0 border transition ${
                catFilter === c.id
                  ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              [{c.code}]
            </button>
          ))}
        </div>

        <div className="max-h-[55vh] overflow-y-auto terminal-scrollbar divide-y divide-[var(--border-subtle)]">
          {results.length === 0 ? (
            <div className="p-8 text-center font-mono text-sm text-[var(--text-muted)]">
              <Search className="w-5 h-5 mx-auto mb-2 opacity-60" />
              No matching command found for &quot;{query}&quot;
            </div>
          ) : (
            results.map((tool, idx) => {
              const cat = CATEGORY_MAP[tool.category];
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={tool.slug}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    navigate(`/tools/${tool.slug}`);
                    setCommandOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                    isSelected ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="font-mono text-[11px] px-1.5 py-0.5 rounded border shrink-0"
                      style={{
                        borderColor: `${cat.accentHex}55`,
                        color: cat.accentHex,
                        backgroundColor: `${cat.accentHex}15`,
                      }}
                    >
                      {cat.code}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {tool.title}
                        </span>
                        {isFavorite(tool.slug) && (
                          <Star className="w-3 h-3 fill-[var(--accent-amber)] text-[var(--accent-amber)] shrink-0" />
                        )}
                        {recentSet.has(tool.slug) && (
                          <span className="font-mono text-[10px] px-1 rounded bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald)]">
                            REC
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate">{tool.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]">
                      /tools/{tool.slug}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 bg-[var(--bg-input)] border-t border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Launch</span>
            <span>ESC Close</span>
          </div>
          <span>{results.length} matched · 100% local</span>
        </div>
      </div>
    </div>
  );
}
