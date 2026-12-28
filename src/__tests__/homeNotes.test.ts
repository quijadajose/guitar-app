import { describe, expect, it } from 'vitest';
import { createNote, noteOpacity, stepNote } from '../screens/homeNotes';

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
});
