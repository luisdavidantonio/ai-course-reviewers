export type ThemeMode = 'light' | 'auto' | 'dark';

const STORAGE_KEYS = ['mega-theme', 'ess-theme', 'cv-theme'] as const;

export function getTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'auto';
  for (const key of STORAGE_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val === 'light' || val === 'dark' || val === 'auto') return val;
    } catch {
      // ignore storage errors
    }
  }
  return 'auto';
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'auto') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', mode);
  }
  root.classList.toggle('dark', resolveIsDark(mode));
}

export function setTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  for (const key of STORAGE_KEYS) {
    try {
      localStorage.setItem(key, mode);
    } catch {
      // ignore
    }
  }
  applyThemeToDocument(mode);
  window.dispatchEvent(new CustomEvent<ThemeMode>('reviewer:theme', { detail: mode }));
}
