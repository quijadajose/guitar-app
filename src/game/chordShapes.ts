/** Posiciones abiertas, de la 6ª cuerda a la 1ª. null = no se toca. */
export interface ChordShape {
  frets: ReadonlyArray<number | null>;
  fingers: ReadonlyArray<number>;
}

const shape = (frets: ReadonlyArray<number | null>, fingers: ReadonlyArray<number>): ChordShape => ({ frets, fingers });

export const CHORD_SHAPES: Readonly<Record<string, ChordShape>> = {
  Am: shape([null, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
  C: shape([null, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  Em: shape([0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
  G: shape([3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
  D: shape([null, null, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  Dm: shape([null, null, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),
  E: shape([0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]),
  F: shape([1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1])
};

/** «dedos 2 3 1», en el orden de las cuerdas; vacío si todo va al aire. */
export function chordFingering(name: string): string {
  const fingers = CHORD_SHAPES[name]?.fingers.filter(f => f > 0) ?? [];
  return fingers.length ? `dedos ${[...new Set(fingers)].sort().join(' ')}` : '';
}
