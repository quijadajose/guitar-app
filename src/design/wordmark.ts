/** Cada visita, el logo sale con una letra distinta. */
export interface Wordmark {
  family: string;
  /** Parámetro de Google Fonts; null si la app ya la trae. */
  query: string | null;
  weight?: number;
  style?: 'italic';
  /** Iguala el tamaño visual: unas letras se ven más chicas que otras. */
  scale?: number;
}

export const WORDMARKS: readonly Wordmark[] = [
  { family: 'Bricolage Grotesque', query: null, weight: 800 },
  { family: 'Yellowtail', query: 'Yellowtail', scale: 1.35 },
  { family: 'Pacifico', query: 'Pacifico' },
  { family: 'Righteous', query: 'Righteous', scale: 1.1 },
  { family: 'Fraunces', query: 'Fraunces:ital,wght@1,900', weight: 900, style: 'italic', scale: 1.1 },
  { family: 'Permanent Marker', query: 'Permanent+Marker' },
  { family: 'Rock Salt', query: 'Rock+Salt', scale: 0.9 },
  { family: 'Rubik Wet Paint', query: 'Rubik+Wet+Paint' },
  { family: 'Shrikhand', query: 'Shrikhand', scale: 1.05 }
];

export function pickWordmark(random = Math.random()): Wordmark {
  return WORDMARKS[Math.min(WORDMARKS.length - 1, Math.floor(random * WORDMARKS.length))];
}

export function applyWordmark(mark: Wordmark = pickWordmark()): void {
  if (mark.query) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    // Solo las letras del logo: la descarga pesa muy poco.
    link.href = `https://fonts.googleapis.com/css2?family=${mark.query}&text=guitar&display=block`;
    document.head.appendChild(link);
  }
  const root = document.documentElement.style;
  root.setProperty('--wordmark-font', `'${mark.family}'`);
  root.setProperty('--wordmark-weight', String(mark.weight ?? 400));
  root.setProperty('--wordmark-style', mark.style ?? 'normal');
  root.setProperty('--wordmark-scale', String(mark.scale ?? 1));
}
