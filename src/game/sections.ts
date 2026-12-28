/** Partes de una canción: bloques de compases iguales, para orientarse y saber dónde se falló. */
export interface Section {
  label: string;
  /** Segundos de la pista. */
  start: number;
  end: number;
}

export interface Judged {
  time: number;
  hit: boolean;
}

export interface SectionResult extends Section {
  index: number;
  total: number;
  hits: number;
  accuracy: number;
}

const MAX_SECTIONS = 8;

/**
 * Cuatro compases por parte; las canciones largas usan bloques mayores para no pasar de ocho.
 * Un resto corto se suma a la parte anterior.
 */
export function buildSections(duration: number, bpm: number, leadIn = 1.5): Section[] {
  const measure = (60 / (bpm > 0 ? bpm : 90)) * 4;
  const measures = Math.max(1, Math.ceil((duration - leadIn) / measure - 0.05));
  const size = Math.max(4, Math.ceil(measures / MAX_SECTIONS / 4) * 4);
  let count = Math.max(1, Math.floor(measures / size));
  if (measures - count * size >= size / 2) count += 1;
  return Array.from({ length: count }, (_, i) => ({
    label: `Parte ${i + 1}`,
    start: i === 0 ? 0 : leadIn + i * size * measure,
    end: i === count - 1 ? duration : leadIn + (i + 1) * size * measure
  }));
}

export function sectionAt(sections: Section[], time: number): number {
  for (let i = sections.length - 1; i >= 0; i--) {
    if (time >= sections[i].start - 0.001) return i;
  }
  return 0;
}

/** Solo las partes que tienen algo que tocar. */
export function sectionResults(sections: Section[], items: Judged[]): SectionResult[] {
  return sections
    .map((section, index) => {
      const own = items.filter(item => sectionAt(sections, item.time) === index);
      const hits = own.filter(item => item.hit).length;
      return { ...section, index, total: own.length, hits, accuracy: own.length ? Math.round((hits / own.length) * 100) : 0 };
    })
    .filter(result => result.total > 0);
}

/** La de menor precisión, si hay algo que mejorar y con qué compararla. */
export function weakestSection(results: SectionResult[]): SectionResult | null {
  if (results.length < 2) return null;
  const worst = results.reduce((a, b) => (b.accuracy < a.accuracy ? b : a));
  return worst.accuracy < 100 ? worst : null;
}
