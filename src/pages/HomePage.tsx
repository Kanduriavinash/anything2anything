import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Cpu, HardDrive, Lock, ShieldCheck, Terminal, Zap } from 'lucide-react';
import { ToolTile } from '../components/layout/ToolTile';
import { UniversalDropZone } from '../components/layout/UniversalDropZone';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/categories';
import { getCategoryCounts, TOOL_BY_SLUG, TOOL_CATALOG } from '../data/catalog';
import { HOME_FAQS } from '../data/guides';

const COUNTS = getCategoryCounts();
const QUICK_ACTION_SLUGS = [
  'image-compress',
  'edit-image-text',
  'pdf-merge',
  'pdf-studio',
  'json-studio',
  'csv-studio',
  'dxf-viewer',
  'jwt-decoder',
  'qr-generator',
  'invoice-generator',
  'password-generator',
  'audio-trimmer',
];

export function HomePage() {
  const { favorites, recent, setCommandOpen } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const recentTools = recent
    .map((r) => TOOL_BY_SLUG[r.slug])
    .filter(Boolean)
    .slice(0, 6);
  const favTools = favorites
    .map((s) => TOOL_BY_SLUG[s])
    .filter(Boolean)
    .slice(0, 6);
  const quickTools = QUICK_ACTION_SLUGS.map((s) => TOOL_BY_SLUG[s]).filter(Boolean);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="terminal-panel rounded-xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]/25">
              <Terminal className="w-3.5 h-3.5" />
              <span>{TOOL_CATALOG.length} free browser tools · No sign-up</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Convert, edit, and check your files{' '}
              <span className="text-[var(--accent-emerald)]">without uploading them.</span>
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              Edit images, merge PDFs, inspect DXF drawings, format JSON and CSV, make invoices, generate QR codes, or trim audio right in your browser tab.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="terminal-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm cursor-pointer"
              >
                <span>Search tools (Ctrl+K)</span>
              </button>
              <Link
                to="/tools"
                className="terminal-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium"
              >
                <span>Browse all tools</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-2.5 shrink-0 text-xs min-w-[260px]">
            {[
              ['Tools', `${TOOL_CATALOG.length}`, 'emerald'],
              ['Categories', '12', 'amber'],
              ['Uploads', 'None', 'emerald'],
              ['Account needed', 'No', 'emerald'],
            ].map(([k, v, tone]) => (
              <div key={k} className="terminal-elevated rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">{k}</div>
                <div
                  className={`text-lg font-bold mt-0.5 ${
                    tone === 'amber' ? 'text-[var(--accent-amber)]' : 'text-[var(--accent-emerald)]'
                  }`}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Universal Drop Zone */}
      <UniversalDropZone />

      {/* Pinned Favorites (if any) */}
      {favTools.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <h2 className="font-semibold text-[var(--text-primary)]">Favorites</h2>
            <Link to="/favorites" className="text-xs font-medium text-[var(--accent-emerald)] hover:underline">
              View all ({favorites.length}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favTools.map((t) => (
              <ToolTile key={t.slug} tool={t} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Used (if any) */}
      {recentTools.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <h2 className="font-semibold text-[var(--text-primary)]">Recently used</h2>
            <Link to="/recent" className="text-xs font-medium text-[var(--accent-emerald)] hover:underline">
              View history ({recent.length}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentTools.map((t) => (
              <ToolTile key={t.slug} tool={t} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Tools */}
      <section className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <h2 className="font-semibold text-[var(--text-primary)]">Popular tools</h2>
          <Link to="/tools" className="text-xs font-medium text-[var(--accent-emerald)] hover:underline">
            All {TOOL_CATALOG.length} tools →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickTools.map((t) => (
            <ToolTile key={t.slug} tool={t} />
          ))}
        </div>
      </section>

      {/* 12 Categories */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Browse by category
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/${cat.id}`}
              className="terminal-panel rounded-xl p-4 hover:border-[var(--accent-emerald)] transition group flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span
                    className="px-2 py-0.5 rounded-md border font-semibold"
                    style={{
                      borderColor: `${cat.accentHex}33`,
                      color: cat.accentHex,
                      backgroundColor: `${cat.accentHex}12`,
                    }}
                  >
                    {cat.code}
                  </span>
                  <span className="text-[var(--text-muted)]">{COUNTS[cat.id]} tools</span>
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-emerald)] transition">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {cat.shortDesc}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <span>Browse {cat.name.toLowerCase()}</span>
                <span className="font-medium text-[var(--accent-emerald)] group-hover:translate-x-0.5 transition-transform">
                  Open →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { icon: Lock, title: 'Stays on your device', body: 'Contracts, invoices, keys, and photos stay in your browser memory — nothing is uploaded.' },
          { icon: Cpu, title: 'Fast & built-in', body: 'Uses standard browser APIs for Canvas, crypto, audio processing, and PDF editing.' },
          { icon: HardDrive, title: 'Transparent storage', body: 'See what is saved in your browser or clear all local data anytime in Settings.' },
          { icon: Zap, title: 'Quick search', body: 'Press Ctrl+K or / anywhere to jump straight to any of the 551 tools.' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="terminal-panel rounded-xl p-4 space-y-2">
            <div className="inline-flex p-2 rounded-lg bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald)]">
              <Icon className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      {/* Guides & Comparisons Strip */}
      <section className="terminal-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-emerald)]" />
          <span>Guides &amp; comparisons:</span>
        </div>
        <div className="flex flex-wrap gap-3 font-medium">
          <Link to="/compare/local-vs-cloud-tools" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Local vs cloud</Link>
          <Link to="/guides/merge-and-compress-pdf" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Merge &amp; compress PDF</Link>
          <Link to="/guides/resize-images-to-webp" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Resize to WebP</Link>
          <Link to="/guides/iphone-safari-offline" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Offline &amp; mobile</Link>
          <Link to="/alternatives/ilovepdf-alternative" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Private PDF alternative</Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="terminal-panel rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {HOME_FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={idx} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-sm font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
