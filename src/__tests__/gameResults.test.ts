import { describe, expect, it } from 'vitest';
import { buildSections, sectionAt, sectionResults, weakestSection } from '../game/sections';
import { compareText } from '../game/history';
import { CHORD_SHAPES } from '../game/chordShapes';
import { CHORD_COLORS } from '../design/colors';

describe('partes de la canción', () => {
  // 120 BPM: un compás dura 2 s y la pista arranca con 1,5 s de entrada.
  const sections = buildSections(1.5 + 16 * 2, 120);

  it('corta cada cuatro compases y cubre toda la duración', () => {
    expect(sections).toHaveLength(4);
    expect(sections[0].start).toBe(0);
    expect(sections[1].start).toBeCloseTo(9.5);
    expect(sections[3].end).toBeCloseTo(33.5);
    expect(sectionAt(sections, 9.5)).toBe(1);
  });

  it('nunca pasa de ocho partes', () => {
    expect(buildSections(1.5 + 120 * 2, 120).length).toBeLessThanOrEqual(8);
  });

  it('señala la parte más floja', () => {
    const results = sectionResults(sections, [
      { time: 2, hit: true }, { time: 10, hit: false }, { time: 11, hit: true }
    ]);
    expect(results.map(r => r.accuracy)).toEqual([100, 50]);
    expect(weakestSection(results)?.label).toBe('Parte 2');
  });
});

describe('historial', () => {
  it('compara con el último intento y con el mejor', () => {
    const previous = [{ at: 1, accuracy: 90, score: 1 }, { at: 2, accuracy: 70, score: 1 }];
    expect(compareText(78, previous)).toBe('+8 puntos vs. tu último intento · mejor: 90 %');
    expect(compareText(95, previous)).toContain('mejor marca');
    expect(compareText(50, [])).toBe('Primer intento guardado');
  });
});

describe('posiciones de acordes', () => {
  it('hay una por cada acorde con color', () => {
    expect(Object.keys(CHORD_SHAPES).sort()).toEqual(Object.keys(CHORD_COLORS).sort());
  });
});
