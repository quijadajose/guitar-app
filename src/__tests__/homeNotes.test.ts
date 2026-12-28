import { describe, expect, it } from 'vitest';
import { beatRound, beatScale, createNote, noteOpacity, pickBeaters, stepNote } from '../screens/homeNotes';

const note = () => ({ ...createNote(800, 600), x: 400, y: 300, rise: 20 });

describe('notas del fondo', () => {
  it('suben y se dan por terminadas al salir por arriba', () => {
    const n = note();
    expect(stepNote(n, 0.5, 800, null)).toBe(true);
    expect(n.y).toBeCloseTo(290);
    n.y = -39;
    expect(stepNote(n, 0.5, 800, null)).toBe(false);
  });

  it('se apartan del puntero cercano y no del lejano', () => {
    const near = note();
    stepNote(near, 0.05, 800, { x: 370, y: 300 });
    expect(near.x).toBeGreaterThan(400);
    const far = note();
    stepNote(far, 0.05, 800, { x: 50, y: 50 });
    expect(far.x).toBe(400);
  });

  it('aparecen abajo y se desvanecen arriba', () => {
    expect(noteOpacity(640, 600)).toBe(0);
    expect(noteOpacity(300, 600)).toBe(1);
    expect(noteOpacity(0, 600)).toBe(0);
  });

  it('laten a tempo y con tonos visibles', () => {
    const beat = 60 / 90;
    expect(beatScale(beat * 0.12)).toBeGreaterThan(1.3);
    expect(beatScale(beat * 0.75)).toBeCloseTo(1);
    expect(beatScale(beat * 3.12)).toBeCloseTo(beatScale(beat * 0.12));
    for (let i = 0; i < 50; i++) {
      const { alpha } = createNote(800, 600);
      expect(alpha).toBeGreaterThanOrEqual(0.25);
      expect(alpha).toBeLessThanOrEqual(0.8);
    }
  });

  it('solo dos laten, y con descansos', () => {
    const beat = 60 / 90;
    expect(beatRound(beat)).toBe(0);
    expect(beatRound(beat * 6)).toBeNull();
    expect(beatRound(beat * 13)).toBe(1);
    const notes = Array.from({ length: 20 }, () => ({ ...note(), y: 300 }));
    expect(pickBeaters(notes, 600)).toHaveLength(2);
  });
});
