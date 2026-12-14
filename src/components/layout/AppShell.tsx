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
      document.title = 'anything2anything — Free Browser-Local File & Dev Tools';
    } else if (p === '/tools') {
      document.title = 'All Tools — anything2anything';
    } else {
      const cat = CATEGORIES.find((c) => `/${c.id}` === p);
      if (cat) {
        document.title = `${cat.name} Tools — anything2anything`;
      } else {
        const label = p.replace(/^\//, '').split('/').pop() ?? 'Tools';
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
              <div className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-emerald)] transition">
                anything2anything
              </div>
              <div className="hidden sm:block text-[10px] font-medium text-[var(--text-muted)]">
                Private local tools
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
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <span className="text-xs text-[var(--text-muted)] truncate">
                Search {TOOL_CATALOG.length} tools (PDF, WebP, JSON, QR)...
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
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border border-[var(--accent-emerald)]/30 cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)] pulse-dot" />
                <span>Runs locally</span>
              </button>
              {privacyOpen && (
                <div
                  className="absolute right-0 mt-2 w-72 terminal-panel rounded-lg p-3.5 text-xs z-50 border border-[var(--border-strong)]"
                  onMouseLeave={() => setPrivacyOpen(false)}
                >
                  <div className="flex items-center gap-2 font-semibold text-[var(--accent-emerald-bright)] mb-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>No uploads required</span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    Files are processed right inside your browser tab. Your documents, images, and passwords never leave your device.
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex justify-between text-[11px] font-medium">
                    <Link
                      to="/privacy"
                      onClick={() => setPrivacyOpen(false)}
                      className="text-[var(--accent-emerald)] hover:underline"
                    >
                      Privacy details →
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setPrivacyOpen(false)}
                      className="text-[var(--text-secondary)] hover:underline"
                    >
                      Storage settings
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium terminal-btn-secondary cursor-pointer"
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Horizontal Category Navigation */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <nav className="max-w-[1440px] mx-auto px-3 sm:px-5 flex items-center lg:flex-wrap gap-1 overflow-x-auto terminal-scrollbar py-1.5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium shrink-0 border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/30'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`
              }
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </NavLink>

            <NavLink
              to="/tools"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium shrink-0 border transition ${
                  isActive
                    ? 'bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald-bright)] border-[var(--accent-emerald)]/30'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`
              }
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>All ({TOOL_CATALOG.length})</span>
            </NavLink>

            <span className="h-4 w-px bg-[var(--border-subtle)] mx-0.5 shrink-0" />

            {CATEGORIES.map((cat) => {
              const active = location.pathname === `/${cat.id}`;
              return (
                <Link
                  key={cat.id}
                  to={`/${cat.id}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium shrink-0 border transition ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--accent-emerald)]/40'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.accentHex }}
                  />
                  <span>{cat.name}</span>
                  <span className="text-[11px] font-normal text-[var(--text-muted)]">{COUNTS[cat.id]}</span>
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

      {/* Compact Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-10 no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div>
            <span className="text-[var(--text-primary)] font-semibold">anything2anything</span>{' '}
            <span>· {TOOL_CATALOG.length} free tools that run in your browser</span>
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
