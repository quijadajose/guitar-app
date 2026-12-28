import { describe, expect, it } from 'vitest';
import { WORDMARKS, pickWordmark } from '../design/wordmark';

describe('logo al azar', () => {
  it('puede salir cualquiera de las nueve letras', () => {
    expect(WORDMARKS).toHaveLength(9);
    const seen = WORDMARKS.map((_, i) => pickWordmark((i + 0.5) / 9).family);
    expect(new Set(seen).size).toBe(9);
    expect(pickWordmark(1).family).toBe('Shrikhand');
  });
});
