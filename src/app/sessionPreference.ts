import { safeGet, safeSet } from '../storage';
import type { GameplaySessionMode } from '../types/gameplay.types';

const KEY = 'guitar.sessionMode';

/** Modo con el que arranca cada canción en solitario. */
export function readSessionMode(): GameplaySessionMode {
  return safeGet(KEY) === 'practice' ? 'practice' : 'performance';
}

export function writeSessionMode(mode: GameplaySessionMode): void {
  safeSet(KEY, mode);
}
