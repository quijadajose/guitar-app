import { describe, expect, it } from 'vitest';
import { chordLessons } from '../songs/chordLessons';
import { sanitizeSongProject } from '../songSafety';

describe('lecciones de acordes', () => {
  it('sobreviven la validación sin perder acordes ni color', () => {
    for (const lesson of Object.values(chordLessons)) {
      const safe = sanitizeSongProject(JSON.parse(JSON.stringify(lesson)));
      expect(safe?.mode).toBe('chords');
      expect(safe?.chords).toEqual(lesson.chords);
    }
  });
});
