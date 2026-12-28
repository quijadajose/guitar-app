import { safeGet, safeSet } from './storage';

/** Qué marca el momento de tocar: la esfera que salta, una línea fija o nada. */
export type GameGuide = 'karaoke' | 'line' | 'none';

const KEY = 'guitar.gameGuide';

export function readGuide(): GameGuide {
  const value = safeGet(KEY);
  return value === 'line' || value === 'none' ? value : 'karaoke';
}

export function applyGuide(guide: GameGuide = readGuide()): void {
  document.documentElement.dataset.guide = guide;
}

export function writeGuide(guide: GameGuide): void {
  safeSet(KEY, guide);
  applyGuide(guide);
  window.dispatchEvent(new CustomEvent('guide-change'));
}
