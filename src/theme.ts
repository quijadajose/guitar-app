import { safeGet, safeSet } from './storage';

export type ThemePreference = 'system' | 'dark' | 'light';

const KEY = 'guitar.theme';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function readTheme(): ThemePreference {
  const value = safeGet(KEY);
  return value === 'dark' || value === 'light' ? value : 'system';
}

export function isLightTheme(): boolean {
  return document.documentElement.dataset.theme === 'light';
}

export function applyTheme(preference: ThemePreference = readTheme()): void {
  const light = preference === 'light' || (preference === 'system' && window.matchMedia(LIGHT_QUERY).matches);
  const theme = light ? 'light' : 'dark';
  if (document.documentElement.dataset.theme === theme) return;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f6f4ef' : '#0d0e12');
  window.dispatchEvent(new CustomEvent('theme-change'));
}

export function writeTheme(preference: ThemePreference): void {
  safeSet(KEY, preference);
  applyTheme(preference);
}

/** Aplica el tema guardado y sigue al sistema mientras la preferencia sea «Sistema». */
export function initTheme(): void {
  applyTheme();
  window.matchMedia(LIGHT_QUERY).addEventListener('change', () => applyTheme());
}
