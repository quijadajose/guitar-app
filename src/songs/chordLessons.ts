import { chordColor } from '../design/colors';
import type { SongProject } from '../types/editor.types';

/** Un acorde por compás de cuatro pulsos, en el orden dado. */
function progression(title: string, section: string, bpm: number, chords: string[]): SongProject {
  return {
    title,
    section,
    bpm,
    mode: 'chords',
    measures: chords.length,
    notes: [],
    chords: chords.map((chord, index) => ({
      id: index + 1,
      measure: index + 1,
      beat: 1,
      chord,
      duration: 4,
      color: chordColor(chord)
    }))
  };
}

export const chordLessons = {
  chords_dos: progression('Primeros dos acordes', 'Mi menor y La menor', 70,
    ['Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Am', 'Am']),
  chords_la_menor: progression('Progresión en La menor', 'La menor, Do y Mi menor', 80,
    ['Am', 'Am', 'C', 'Em', 'Am', 'Am', 'C', 'Em']),
  chords_sol: progression('Vuelta en Sol', 'Sol, Do y Re', 80,
    ['G', 'G', 'C', 'D', 'G', 'G', 'C', 'D']),
  chords_cuatro: progression('Cuatro acordes', 'Do, Sol, La menor y Fa', 90,
    ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'])
};
