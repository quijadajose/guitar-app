import { sanitizeFinger } from '../songSafety';

/** Los colores de dedo viven en styles/tokens.css; desde TS solo se los nombra. */
export function fingerColor(finger: number): string {
  return `var(--finger-${sanitizeFinger(finger)})`;
}

/** Color del texto que va encima del color de dedo. */
export function onFingerColor(finger: number): string {
  return `var(--on-finger-${sanitizeFinger(finger)})`;
}

export function fingerGradient(finger: number): string {
  const value = sanitizeFinger(finger);
  return `linear-gradient(180deg, var(--finger-${value}) 0%, var(--finger-${value}-deep) 100%)`;
}

/**
 * Color por acorde. Van en hexadecimal porque se guardan dentro de cada canción
 * y songSafety los valida al cargarla.
 */
export const CHORD_COLORS: Readonly<Record<string, string>> = {
  Am: '#ea5b57', C: '#27ae60', Em: '#e67e22', G: '#aa22e6',
  D: '#3498db', Dm: '#9b59b6', F: '#1abc9c', E: '#f39c12'
};

export const DEFAULT_CHORD_COLOR = '#ea5b57';

export function chordColor(name: string): string {
  return CHORD_COLORS[name] ?? DEFAULT_CHORD_COLOR;
}
