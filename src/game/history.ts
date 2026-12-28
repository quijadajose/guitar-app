import { safeGet, safeSet } from '../storage';

/** Puntajes guardados solo en este aparato. */
export interface Attempt {
  at: number;
  accuracy: number;
  score: number;
}

const KEY = 'guitar.history.v1';
const KEEP = 20;

function readAll(): Record<string, Attempt[]> {
  try {
    const parsed: unknown = JSON.parse(safeGet(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, Attempt[]> : {};
  } catch {
    return {};
  }
}

export function songKey(mode: string, title: string): string {
  return `${mode}:${title}`;
}

export function attemptsFor(key: string): Attempt[] {
  const list = readAll()[key];
  return Array.isArray(list) ? list.filter(a => Number.isFinite(a?.accuracy)) : [];
}

export function bestAccuracy(key: string): number | null {
  const list = attemptsFor(key);
  return list.length ? Math.max(...list.map(a => a.accuracy)) : null;
}

/** Guarda el intento y devuelve los anteriores, para poder comparar. */
export function recordAttempt(key: string, attempt: Attempt): Attempt[] {
  const previous = attemptsFor(key);
  safeSet(KEY, JSON.stringify({ ...readAll(), [key]: [...previous, attempt].slice(-KEEP) }));
  return previous;
}

export function compareText(accuracy: number, previous: Attempt[]): string {
  const last = previous.at(-1);
  if (!last) return 'Primer intento guardado';
  const diff = accuracy - last.accuracy;
  const best = Math.max(...previous.map(a => a.accuracy));
  const trend = diff === 0 ? 'Igual que tu último intento' : `${diff > 0 ? '+' : '−'}${Math.abs(diff)} puntos vs. tu último intento`;
  return accuracy > best ? `${trend} · ¡tu mejor marca!` : `${trend} · mejor: ${best} %`;
}
