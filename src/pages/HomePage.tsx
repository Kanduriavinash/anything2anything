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
      {/* Cyber Terminal Hero Banner */}
      <section className="terminal-panel rounded-lg p-5 sm:p-7 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded font-mono text-[11px] bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]">
              <Terminal className="w-3.5 h-3.5" />
              <span>ANYTHING2ANYTHING // {TOOL_CATALOG.length}+ BROWSER-LOCAL TOOLS</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Convert, Edit, Inspect &amp; Generate —{' '}
              <span className="text-[var(--accent-emerald-bright)]">Zero Bytes Uploaded.</span>
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Every PDF merge, image compression, DXF CAD viewer, audio DSP transform, JWT check, invoice PDF, and AES-256 encryption executes strictly inside your browser tab via Canvas, Web Crypto, Web Audio, and local engines.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="terminal-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded font-mono text-xs cursor-pointer"
              >
                <span>$ LAUNCH_COMMAND_PALETTE (Ctrl+K)</span>
              </button>
              <Link
                to="/tools"
                className="terminal-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded font-mono text-xs"
              >
                <span>BROWSE_DIRECTORY</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Live Runtime Telemetry Matrix */}
          <div className="grid grid-cols-2 gap-2.5 shrink-0 font-mono text-xs min-w-[260px]">
            {[
              ['UNIQUE_TOOLS', `${TOOL_CATALOG.length}+`, 'emerald'],
              ['CATEGORIES', '12', 'amber'],
              ['SERVER_UPLOADS', '0 BYTES', 'emerald'],
              ['ACCOUNTS_NEEDED', 'NONE', 'emerald'],
            ].map(([k, v, tone]) => (
              <div key={k} className="terminal-elevated rounded-md p-3">
                <div className="text-[10px] text-[var(--text-muted)]">{k}</div>
                <div
                  className={`text-lg font-bold mt-0.5 ${
                    tone === 'amber' ? 'text-[var(--accent-amber)]' : 'text-[var(--accent-emerald-bright)]'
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
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[var(--accent-amber)]">// PINNED_FAVORITES</span>
            <Link to="/favorites" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">
              VIEW ALL ({favorites.length}) →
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
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[var(--accent-emerald)]">// RECENTLY_EXECUTED</span>
            <Link to="/recent" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">
              HISTORY ({recent.length}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentTools.map((t) => (
              <ToolTile key={t.slug} tool={t} />
            ))}
          </div>
        </section>
      )}

      {/* Quick Launch Workbenches */}
      <section className="space-y-3">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[var(--accent-emerald)]">// FLAGSHIP_WORKBENCHES</span>
          <Link to="/tools" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">
            ALL {TOOL_CATALOG.length} TOOLS →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickTools.map((t) => (
            <ToolTile key={t.slug} tool={t} />
          ))}
        </div>
      </section>

      {/* 12 Category Command Grid */}
      <section className="space-y-3">
        <div className="font-mono text-xs text-[var(--text-secondary)]">
          // 12_TOOL_CATEGORIES
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/${cat.id}`}
              className="terminal-panel rounded-lg p-4 hover:border-[var(--accent-emerald)] transition group flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-xs mb-2">
                  <span
                    className="px-2 py-0.5 rounded border font-bold"
                    style={{
                      borderColor: `${cat.accentHex}66`,
                      color: cat.accentHex,
                      backgroundColor: `${cat.accentHex}16`,
                    }}
                  >
                    [{cat.code}]
                  </span>
                  <span className="text-[var(--text-muted)]">{COUNTS[cat.id]} tools</span>
                </div>
                <h2 className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-emerald-bright)] transition">
                  {cat.name}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {cat.shortDesc}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)]">
                <span>/{cat.id}</span>
                <span className="text-[var(--accent-emerald)] group-hover:translate-x-0.5 transition-transform">
                  OPEN →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Sensitive Workflows Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { icon: Lock, title: 'Zero-Upload Guarantee', body: 'NDA contracts, invoices, private keys & raw photos stay strictly in your RAM.' },
          { icon: Cpu, title: 'Native Web APIs', body: 'Hardware-accelerated Canvas, Web Crypto AES-256-GCM, Web Audio DSP & PDF.js.' },
          { icon: HardDrive, title: 'Local Storage Transparency', body: 'Inspect exact IndexedDB/localStorage bytes or wipe local history in one click.' },
          { icon: Zap, title: 'Keyboard-First Launcher', body: 'Press Ctrl+K or / anywhere to jump instantly between 550+ local utilities.' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="terminal-panel rounded-lg p-4 space-y-2">
            <div className="inline-flex p-2 rounded bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)]">
              <Icon className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{title}</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      {/* Guides & Comparisons Strip */}
      <section className="terminal-panel rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2 text-[var(--accent-emerald)]">
          <ShieldCheck className="w-4 h-4" />
          <span>WORKFLOW_GUIDES_&_COMPARISONS:</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/compare/local-vs-cloud-tools" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Local vs Cloud</Link>
          <Link to="/guides/merge-and-compress-pdf" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Merge &amp; Compress PDF</Link>
          <Link to="/guides/resize-images-to-webp" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Resize to WebP</Link>
          <Link to="/guides/iphone-safari-offline" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Offline / Mobile Guide</Link>
          <Link to="/alternatives/ilovepdf-alternative" className="text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]">Zero-Upload PDF Alternative</Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="terminal-panel rounded-lg p-5 space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--accent-amber)]">
          // FREQUENTLY_ASKED_QUESTIONS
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
