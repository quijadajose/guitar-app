import { guitarAudio } from '../../audio/audioEngine';
import { STEPS_PER_BEAT, STEPS_PER_MEASURE, STEP_CELL_PX, noteStep } from '../../rhythm';
import type { SongEditor } from '../editor';

const cellSelector = (string: number, measure: number, step: number): string =>
  `.matrix-beat-cell[data-string="${string}"][data-measure="${measure}"][data-step="${step}"]`;

/** Deja una sola celda en el orden de tabulación y le da el foco. */
export function focusCell(string: number, measure: number, step: number): void {
  const matrix = document.getElementById('editor-matrix-grid');
  const cell = matrix?.querySelector<HTMLElement>(cellSelector(string, measure, step));
  if (!matrix || !cell) return;
  matrix.querySelector<HTMLElement>('.matrix-beat-cell[tabindex="0"]')?.setAttribute('tabindex', '-1');
  cell.tabIndex = 0;
  cell.focus();
}

/** Flechas para moverse, 0-9 pone el traste, Supr borra, Enter abre el selector. */
function onGridKey(eng: SongEditor, event: KeyboardEvent): void {
  const cell = (event.target as HTMLElement).closest<HTMLElement>('.matrix-beat-cell');
  if (!cell || event.ctrlKey || event.metaKey || event.altKey) return;
  const string = Number(cell.dataset.string);
  const measure = Number(cell.dataset.measure);
  const beat = Number(cell.dataset.beat);
  const step = Number(cell.dataset.step);
  const total = eng.currentSong.measures * STEPS_PER_MEASURE;
  const index = (measure - 1) * STEPS_PER_MEASURE + step - 1;

  const move = (nextString: number, nextIndex: number): void => {
    const clamped = Math.max(0, Math.min(total - 1, nextIndex));
    focusCell(
      Math.max(1, Math.min(6, nextString)),
      Math.floor(clamped / STEPS_PER_MEASURE) + 1,
      (clamped % STEPS_PER_MEASURE) + 1
    );
  };
  const select = (): void => {
    eng.selectedCell = { string, measure, beat, step, cellElement: cell };
  };

  switch (event.key) {
    case 'ArrowLeft': move(string, index - 1); break;
    case 'ArrowRight': move(string, index + 1); break;
    case 'ArrowUp': move(string - 1, index); break;
    case 'ArrowDown': move(string + 1, index); break;
    case 'Home': move(string, index - (step - 1)); break;
    case 'End': move(string, index - (step - 1) + STEPS_PER_MEASURE - 1); break;
    case 'Enter':
    case ' ': eng.handleCellClick(cell, string, measure, beat, step, event as unknown as MouseEvent); break;
    case 'Delete':
    case 'Backspace':
      select();
      eng.deleteSelectedNote();
      focusCell(string, measure, step);
      break;
    default: {
      if (!/^[0-9]$/.test(event.key)) return;
      select();
      const existing = eng.currentSong.notes.find(
        n => n.string === string && n.measure === measure && noteStep(n) === step
      );
      eng.selectedFret = Number(event.key);
      if (existing) eng.selectedFinger = existing.finger;
      if (eng.selectedFret === 0) eng.selectedFinger = 0;
      else if (eng.selectedFinger === 0) eng.selectedFinger = 1;
      eng.applySelectedNote();
      guitarAudio.playString(string, eng.selectedFret);
      focusCell(string, measure, step);
    }
  }
  event.preventDefault();
}

/** En acordes: flechas eligen el pulso y Enter abre el selector. */
function onChordLaneKey(eng: SongEditor, lane: HTMLElement, event: KeyboardEvent): void {
  if (event.target !== lane || eng.currentSong.mode !== 'chords') return;
  const last = eng.currentSong.measures * 4 - 1;
  let beat = Number(lane.dataset.cursor ?? 0);
  if (event.key === 'ArrowLeft') beat -= 1;
  else if (event.key === 'ArrowRight') beat += 1;
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    eng.promptAddChord(Math.floor(beat / 4) + 1, (beat % 4) + 1);
    return;
  } else return;
  event.preventDefault();
  beat = Math.max(0, Math.min(last, beat));
  lane.dataset.cursor = String(beat);
  const width = STEP_CELL_PX * STEPS_PER_BEAT;
  const track = document.getElementById('chord-lane-track');
  track?.style.setProperty('--cursor-left', `${beat * width}px`);
  lane.scrollLeft = Math.max(0, beat * width - lane.clientWidth / 2);
  lane.setAttribute('aria-label', `Pista de acordes. Compás ${Math.floor(beat / 4) + 1}, pulso ${(beat % 4) + 1}`);
}

export function setupGridKeyboard(eng: SongEditor): void {
  document.getElementById('editor-matrix-grid')?.addEventListener('keydown', event => onGridKey(eng, event));
  const lane = document.getElementById('editor-chord-lane');
  lane?.addEventListener('keydown', event => onChordLaneKey(eng, lane, event));
}
