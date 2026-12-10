const KEY = 'theme';

/** Announced on `window` so drawings that copied colors can redraw. */
export const THEME_EVENT = 'themechange';

export const isDark = (): boolean => document.documentElement.classList.contains('dark');

function remembered(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null; // Storage can be blocked; the system preference still applies.
  }
}

/** Applies the person's saved choice or, without one, the system preference. */
export function initTheme(): void {
  const saved = remembered();
  const system = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  document.documentElement.classList.toggle('dark', saved ? saved === 'dark' : system);
}

/** Switches between light and dark and remembers it. */
export function toggleTheme(): void {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    window.localStorage.setItem(KEY, dark ? 'dark' : 'light');
  } catch {
    // The choice lasts until the page is closed.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}
