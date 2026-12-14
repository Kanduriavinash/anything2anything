import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { DensityMode, HandoffFileRecord, ThemeMode } from '../types/tool';
import { clearHandoffStorage } from '../utils/fileHandoff';
import {
  clearStoredRecent,
  eraseAllA2AData,
  getStoredDensity,
  getStoredFavorites,
  getStoredRecent,
  getStoredTheme,
  pushStoredRecent,
  setStoredDensity,
  setStoredFavorites,
  setStoredTheme,
  type RecentEntry,
} from '../utils/storage';

interface AppContextValue {
  theme: ThemeMode;
  resolvedTheme: 'dark' | 'light';
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  density: DensityMode;
  setDensity: (mode: DensityMode) => void;
  favorites: string[];
  isFavorite: (slug: string) => boolean;
  toggleFavorite: (slug: string) => void;
  recent: RecentEntry[];
  recordToolUse: (slug: string) => void;
  clearRecent: () => void;
  wipeAllLocalData: () => Promise<void>;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  activeHandoffPreview: HandoffFileRecord | null;
  setActiveHandoffPreview: (rec: HandoffFileRecord | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveSystemTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => getStoredTheme());
  const [systemPref, setSystemPref] = useState<'dark' | 'light'>(() => resolveSystemTheme());
  const [density, setDensityState] = useState<DensityMode>(() => getStoredDensity());
  const [favorites, setFavorites] = useState<string[]>(() => getStoredFavorites());
  const [recent, setRecent] = useState<RecentEntry[]>(() => getStoredRecent());
  const [commandOpen, setCommandOpen] = useState(false);
  const [activeHandoffPreview, setActiveHandoffPreview] = useState<HandoffFileRecord | null>(null);

  const resolvedTheme: 'dark' | 'light' = theme === 'system' ? systemPref : theme;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => setSystemPref(mq.matches ? 'light' : 'dark');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !commandOpen &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement) &&
        !(e.target as HTMLElement | null)?.isContentEditable
      ) {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    setStoredTheme(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const currentResolved = prev === 'system' ? resolveSystemTheme() : prev;
      const next: ThemeMode = currentResolved === 'dark' ? 'light' : 'dark';
      setStoredTheme(next);
      return next;
    });
  }, []);

  const setDensity = useCallback((mode: DensityMode) => {
    setDensityState(mode);
    setStoredDensity(mode);
  }, []);

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      setStoredFavorites(next);
      return next;
    });
  }, []);

  const recordToolUse = useCallback((slug: string) => {
    setRecent(pushStoredRecent(slug));
  }, []);

  const clearRecent = useCallback(() => {
    clearStoredRecent();
    setRecent([]);
  }, []);

  const wipeAllLocalData = useCallback(async () => {
    eraseAllA2AData();
    await clearHandoffStorage();
    setFavorites([]);
    setRecent([]);
    setActiveHandoffPreview(null);
    setThemeState('light');
    setDensityState('compact');
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      density,
      setDensity,
      favorites,
      isFavorite,
      toggleFavorite,
      recent,
      recordToolUse,
      clearRecent,
      wipeAllLocalData,
      commandOpen,
      setCommandOpen,
      activeHandoffPreview,
      setActiveHandoffPreview,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      density,
      setDensity,
      favorites,
      isFavorite,
      toggleFavorite,
      recent,
      recordToolUse,
      clearRecent,
      wipeAllLocalData,
      commandOpen,
      activeHandoffPreview,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
