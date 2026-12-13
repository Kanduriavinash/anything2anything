import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Lock, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_MAP } from '../../data/categories';
import { getDefaultFaqs, getDefaultSteps, getRelatedTools } from '../../data/catalog';
import type { ToolDefinition } from '../../types/tool';
import { ToolTile } from './ToolTile';

interface ToolWorkbenchShellProps {
  tool: ToolDefinition;
  statusText?: string;
  children: React.ReactNode;
}

export function ToolWorkbenchShell({ tool, statusText, children }: ToolWorkbenchShellProps) {
  const { isFavorite, toggleFavorite } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const cat = CATEGORY_MAP[tool.category];
  const fav = isFavorite(tool.slug);
  const steps = getDefaultSteps(tool);
  const faqs = getDefaultFaqs(tool);
  const related = getRelatedTools(tool, 6);

  return (
    <div className="space-y-6">
      {/* Terminal Breadcrumb & Tool Header */}
      <div className="terminal-panel rounded-lg p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <nav className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]">
            <Link to="/" className="hover:text-[var(--accent-emerald)]">
              ~
            </Link>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/${tool.category}`} className="hover:text-[var(--accent-emerald)]">
              {cat.name}
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[var(--text-primary)]">{tool.slug}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-mono text-[11px] bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald-bright)] pulse-dot" />
              <Lock className="w-3 h-3" />
              <span>100% LOCAL · NO UPLOAD</span>
            </span>

            <button
              type="button"
              onClick={() => toggleFavorite(tool.slug)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-mono text-[11px] border cursor-pointer transition ${
                fav
                  ? 'bg-[var(--accent-amber-dim)] text-[var(--accent-amber)] border-[var(--accent-amber)]'
                  : 'terminal-btn-secondary'
              }`}
            >
              <Star className={`w-3 h-3 ${fav ? 'fill-current' : ''}`} />
              <span>{fav ? 'PINNED' : 'PIN'}</span>
            </button>

            <a
              href="#related-tools"
              className="terminal-btn-secondary px-2.5 py-1 rounded font-mono text-[11px]"
            >
              RELATED
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="font-mono text-xs font-bold px-2 py-0.5 rounded border"
                style={{
                  borderColor: `${cat.accentHex}66`,
                  color: cat.accentHex,
                  backgroundColor: `${cat.accentHex}18`,
                }}
              >
                [{cat.code}]
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {tool.title}
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-3xl">
              {tool.description}
            </p>
          </div>
          {statusText && (
            <div className="font-mono text-[11px] px-2.5 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--accent-emerald)]">
              {statusText}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Workbench */}
      <div className="space-y-4">{children}</div>

      {/* Live Telemetry Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)]">
        <span>EXEC_MODE: BROWSER_RUNTIME // ENGINE: {tool.engine.toUpperCase()}</span>
        <span>NET_UPLOAD: 0 BYTES // WORKER: {tool.mode}</span>
      </div>

      {/* How To Use + FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="terminal-panel rounded-lg p-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--accent-emerald)] mb-3">
            // EXECUTION_WORKFLOW
          </h2>
          <ol className="space-y-2.5">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-xs text-[var(--text-secondary)]">
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-emerald-bright)] shrink-0">
                  0{i + 1}
                </span>
                <span className="pt-0.5 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="terminal-panel rounded-lg p-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--accent-amber)] mb-3">
            // SPECIFICATIONS_&_FAQ
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {faqs.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} className="py-2 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs font-medium text-[var(--text-primary)] py-1 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1 pb-1">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Related Tools */}
      <section id="related-tools" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            // RELATED_{cat.code}_WORKBENCHES
          </h2>
          <Link
            to={`/${tool.category}`}
            className="font-mono text-xs text-[var(--accent-emerald)] hover:underline"
          >
            VIEW ALL {cat.name.toUpperCase()} →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {related.map((rel) => (
            <ToolTile key={rel.slug} tool={rel} />
          ))}
        </div>
      </section>
    </div>
  );
}
