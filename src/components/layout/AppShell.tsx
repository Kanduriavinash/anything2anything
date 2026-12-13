import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Clock,
  Grid2X2,
  Home,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  Terminal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORIES } from '../../data/categories';
import { getCategoryCounts, TOOL_CATALOG } from '../../data/catalog';
import { CommandPalette } from './CommandPalette';

const COUNTS = getCategoryCounts();

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    resolvedTheme,
    toggleTheme,
    favorites,
    recent,
    setCommandOpen,
  } = useApp();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const p = location.pathname;
    if (p.startsWith('/tools/')) return;
    if (p === '/') {
      document.title = 'anything2anything // 500+ Browser-Local Utility Workbench';
    } else if (p === '/tools') {
      document.title = 'All Tools — anything2anything';
    } else {
      const cat = CATEGORIES.find((c) => `/${c.id}` === p);
      if (cat) {
        document.title = `${cat.name} Tools — anything2anything`;
      } else {
        const label = p.replace(/^\//, '').split('/').pop() ?? 'Workbench';
        document.title = `${label.charAt(0).toUpperCase() + label.slice(1)} — anything2anything`;
      }
    }
  }, [location.pathname]);

  return (
    <div className="terminal-backdrop min-h-screen flex flex-col overflow-x-hidden">
      {/* Top Cyber Command Header (NO fixed left sidebar — distinct from JellyKit) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand Mark */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <div className="w-8 h-8 rounded border border-[var(--accent-emerald)] bg-[var(--accent-emerald-dim)] flex items-center justify-center">
              <Terminal className="w-4 h-4 text-[var(--accent-emerald-bright)]" />
            </div>
            <div className="leading-tight">
              <div className="font-mono text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-emerald-bright)] transition">
                anything2anything
              </div>
              <div className="hidden sm:block font-mono text-[10px] text-[var(--accent-emerald)] tracking-widest">
                A2A // LOCAL_WORKBENCH
              </div>
            </div>
          </Link>

          {/* Center Command Launcher Trigger */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex-1 min-w-0 max-w-xl flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 rounded-md terminal-input hover:border-[var(--accent-emerald)] transition cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-[var(--accent-emerald)] shrink-0" />
              <span className="font-mono text-xs text-[var(--text-muted)] truncate">
                $ launch {TOOL_CATALOG.length}+ tools (pdf, webp, dxf, jwt)...
              </span>
            </span>
            <kbd className="hidden md:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
              Ctrl+K
            </kbd>
          </button>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setPrivacyOpen((p) => !p)}
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-mono text-[11px] bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)] cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald-bright)] pulse-dot" />
                <span>LOCAL_ONLY</span>
              </button>
              {privacyOpen && (
                <div
                  className="absolute right-0 mt-2 w-72 terminal-panel rounded-lg p-3.5 text-xs z-50 border border-[var(--border-strong)]"
                  onMouseLeave={() => setPrivacyOpen(false)}
                >
                  <div className="flex items-center gap-2 font-mono text-[var(--accent-emerald-bright)] mb-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>ZERO-UPLOAD ARCHITECTURE</span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    Every file conversion, PDF edit, cryptographic operation, and audio/video process runs inside your active browser tab. No files are uploaded.
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex justify-between font-mono text-[11px]">
                    <Link
                      to="/privacy"
                      onClick={() => setPrivacyOpen(false)}
                      className="text-[var(--accent-emerald)] hover:underline"
                    >
                      Privacy Center →
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setPrivacyOpen(false)}
                      className="text-[var(--text-secondary)] hover:underline"
                    >
                      Inspect Storage
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/favorites"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2.5 py-1.5 rounded font-mono text-xs border transition ${
                  isActive
                    ? 'bg-[var(--accent-amber-dim)] text-[var(--accent-amber)] border-[var(--accent-amber)]'
                    : 'terminal-btn-secondary'
                }`
              }
              title="Pinned Favorites"
            >
              <Star className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{favorites.length}</span>
            </NavLink>

            <NavLink
              to="/recent"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2.5 py-1.5 rounded font-mono text-xs border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`
              }
              title="Recent Tools"
            >
              <Clock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{recent.length}</span>
            </NavLink>

            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `p-1.5 rounded border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'terminal-btn-secondary'
                }`
              }
              title="Settings & Storage"
            >
              <Settings className="w-4 h-4" />
            </NavLink>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded terminal-btn-secondary cursor-pointer"
              title={resolvedTheme === 'dark' ? 'Switch to Phosphor Light' : 'Switch to Cyber Dark'}
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Horizontal Terminal Category Ribbon */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-input)]">
          <nav className="max-w-[1440px] mx-auto px-3 sm:px-5 flex items-center lg:flex-wrap gap-1 overflow-x-auto terminal-scrollbar py-1.5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2 py-1 rounded font-mono text-[11px] shrink-0 border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`
              }
            >
              <Home className="w-3 h-3" />
              <span>HOME</span>
            </NavLink>

            <NavLink
              to="/tools"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2 py-1 rounded font-mono text-[11px] shrink-0 border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`
              }
            >
              <Grid2X2 className="w-3 h-3" />
              <span>ALL ({TOOL_CATALOG.length})</span>
            </NavLink>

            <span className="h-4 w-px bg-[var(--border-subtle)] mx-0.5 shrink-0" />

            {CATEGORIES.map((cat) => {
              const active = location.pathname === `/${cat.id}`;
              return (
                <Link
                  key={cat.id}
                  to={`/${cat.id}`}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono text-[11px] shrink-0 border transition ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--accent-emerald)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span style={{ color: cat.accentHex }}>[{cat.code}]</span>
                  <span>{cat.name}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{COUNTS[cat.id]}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 py-6">
        {children}
      </main>

      {/* Compact Terminal Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-10 no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs text-[var(--text-muted)]">
          <div>
            <span className="text-[var(--text-primary)] font-semibold">anything2anything</span>{' '}
            <span>// {TOOL_CATALOG.length} Browser-Local Tools across 12 Categories · Zero Uploads</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/tools" className="hover:text-[var(--accent-emerald)]">
              Directory
            </Link>
            <Link to="/compare/local-vs-cloud-tools" className="hover:text-[var(--accent-emerald)]">
              Local vs Cloud
            </Link>
            <Link to="/guides/iphone-safari-offline" className="hover:text-[var(--accent-emerald)]">
              Offline Guide
            </Link>
            <Link to="/privacy" className="hover:text-[var(--accent-emerald)]">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[var(--accent-emerald)]">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-[var(--accent-emerald)]">
              Contact
            </Link>
            <Link to="/settings" className="hover:text-[var(--accent-emerald)]">
              Settings
            </Link>
          </div>
        </div>
      </footer>

      <CommandPalette />
    </div>
  );
}
