import type { ContactTicket, DensityMode, ThemeMode } from '../types/tool';

const KEYS = {
  theme: 'a2a.theme.v2',
  density: 'a2a.density',
  favorites: 'a2a.favorites',
  recent: 'a2a.recent',
  tickets: 'a2a.contactTickets',
  invoiceDraft: 'a2a.invoiceDraft',
} as const;

export function getStoredTheme(): ThemeMode {
  const raw = localStorage.getItem(KEYS.theme);
  if (raw === 'dark' || raw === 'light' || raw === 'system') return raw;
  return 'light';
}

export function setStoredTheme(mode: ThemeMode): void {
  localStorage.setItem(KEYS.theme, mode);
}

export function getStoredDensity(): DensityMode {
  const raw = localStorage.getItem(KEYS.density);
  return raw === 'comfortable' ? 'comfortable' : 'compact';
}

export function setStoredDensity(mode: DensityMode): void {
  localStorage.setItem(KEYS.density, mode);
}

export function getStoredFavorites(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS.favorites) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function setStoredFavorites(slugs: string[]): void {
  localStorage.setItem(KEYS.favorites, JSON.stringify(Array.from(new Set(slugs))));
}

export interface RecentEntry {
  slug: string;
  usedAt: number;
}

export function getStoredRecent(): RecentEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS.recent) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.slug === 'string' &&
        typeof item.usedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function pushStoredRecent(slug: string): RecentEntry[] {
  const existing = getStoredRecent().filter((r) => r.slug !== slug);
  const next = [{ slug, usedAt: Date.now() }, ...existing].slice(0, 48);
  localStorage.setItem(KEYS.recent, JSON.stringify(next));
  return next;
}

export function clearStoredRecent(): void {
  localStorage.removeItem(KEYS.recent);
}

export function getStoredTickets(): ContactTicket[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS.tickets) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredTicket(ticket: ContactTicket): ContactTicket[] {
  const next = [ticket, ...getStoredTickets()].slice(0, 50);
  localStorage.setItem(KEYS.tickets, JSON.stringify(next));
  return next;
}

export function getLocalStorageStats(): { keyCount: number; totalBytes: number; keys: Array<{ key: string; bytes: number }> } {
  const keys: Array<{ key: string; bytes: number }> = [];
  let totalBytes = 0;
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key) continue;
    const val = localStorage.getItem(key) ?? '';
    const bytes = new Blob([key, val]).size;
    totalBytes += bytes;
    keys.push({ key, bytes });
  }
  keys.sort((a, b) => b.bytes - a.bytes);
  return { keyCount: keys.length, totalBytes, keys };
}

export function eraseAllA2AData(): void {
  const toDelete: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith('a2a.')) toDelete.push(key);
  }
  toDelete.forEach((k) => localStorage.removeItem(k));
}

export { KEYS as STORAGE_KEYS };
