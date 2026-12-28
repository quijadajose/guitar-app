import { noteNameForString, readNoteNaming } from '../../notation/notationPreference';
import { sectionAt, weakestSection, type SectionResult } from '../../game/sections';
import type { GameplayEngine } from '../gameplay';

const SOLFEGE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Escribe solo si cambió: esto corre en cada cuadro del juego. */
function put(el: Element | null, text: string): void {
  if (el && el.textContent !== text) el.textContent = text;
}

let heardTimer = 0;

/** Lo último que captó el micrófono. */
export function showHeard(freq: number): void {
  const el = document.getElementById('hud-heard');
  if (!el || !(freq > 0)) return;
  const names = readNoteNaming() === 'letters' ? LETTERS : SOLFEGE;
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  put(el, `Oigo: ${names[((midi % 12) + 12) % 12]}`);
  window.clearTimeout(heardTimer);
  heardTimer = window.setTimeout(() => put(el, ''), 1500);
}

/** Canción, parte, tiempo y la nota que toca ahora. */
export function updateHudSong(eng: GameplayEngine): void {
  const view = document.getElementById(eng.mode === 'notes' ? 'view-notes' : 'view-chords');
  if (!view) return;
  const part = eng.sections[sectionAt(eng.sections, eng.currentTime)];
  const session = eng.sessionMode === 'practice' ? 'Práctica' : 'Interpretar';
  const where = `${part?.label ?? ''} de ${eng.sections.length} · ${clock(eng.currentTime)} / ${clock(eng.songDuration)}`;
  put(view.querySelector('.hud-song-title'), eng.songTitle);
  put(view.querySelector('.hud-song-meta'), `${session} · ${where}`);
  put(document.getElementById('pause-where'), `${eng.songTitle} · ${where}`);

  if (eng.mode !== 'notes') return;
  const next = eng.notesTrack.find(n => !n.hit && !n.missed && n.time + n.hold >= eng.currentTime);
  const text = !next ? '' : next.fret === 0
    ? `Sigue: cuerda ${next.string} (${noteNameForString(next.string)}) al aire`
    : `Sigue: cuerda ${next.string} (${noteNameForString(next.string)}) · traste ${next.fret}${next.finger ? ` · dedo ${next.finger}` : ''}`;
  put(document.getElementById('hud-now-note'), text);
}

/** Una fila por parte, con el valor escrito, y el botón para practicar la más floja. */
export function renderSectionResults(results: SectionResult[], canPractice: boolean): void {
  const list = document.getElementById('perf-sections');
  const button = document.getElementById('perf-btn-section') as HTMLButtonElement | null;
  const weakest = weakestSection(results);
  list?.replaceChildren(...results.map(result => {
    const row = document.createElement('li');
    const isWeakest = result.index === weakest?.index;
    if (isWeakest) row.className = 'is-weakest';
    const name = document.createElement('span');
    name.textContent = result.label;
    const bar = document.createElement('span');
    bar.className = 'perf-bar';
    bar.style.setProperty('--value', `${result.accuracy}%`);
    const value = document.createElement('span');
    value.textContent = `${result.accuracy} %`;
    const note = document.createElement('span');
    note.textContent = isWeakest ? 'la más floja' : '';
    row.append(name, bar, value, note);
    return row;
  }));
  if (!button) return;
  button.hidden = !weakest || !canPractice;
  if (weakest) {
    button.textContent = `Practicar ${weakest.label.toLowerCase()}`;
    button.dataset.section = String(weakest.index);
  }
}
