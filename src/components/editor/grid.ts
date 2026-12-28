import { CHORD_COLORS, chordColor } from '../../design/colors';
import { guitarAudio } from '../../audio/audioEngine';
import type { EditorNote } from '../../types/editor.types';
import { STEPS_PER_BEAT, STEPS_PER_MEASURE, STEP_CELL_PX, beatFromStep, lastContentStepIndex, noteDurationSteps, noteStep } from '../../rhythm';
import { fingerChipClass, sanitizeCssColor } from '../../songSafety';
import { scheduleEditorSheet } from './sheetSync';
import type { SongEditor } from '../editor';

export function renderHeaderMeasures(eng: SongEditor): void {
  const row = document.getElementById('timeline-measures-row');
  if (!row) return;

  row.replaceChildren();
  for (let m = 1; m <= eng.currentSong.measures; m++) {
    const badge = document.createElement('div');
    badge.className = 'timeline-measure-badge';
    badge.textContent = `Compás ${m}`;
    row.appendChild(badge);
  }
}

export function renderGrid(eng: SongEditor): void {
  const matrix = document.getElementById('editor-matrix-grid');
  scheduleEditorSheet(eng.currentSong);
  if (!matrix) return;

  matrix.replaceChildren();

  // Índice de notas por celda: evita recorrer todas las notas en cada una de las
  // (compases × 16 × 6) celdas, que con canciones largas se vuelve cuadrático.
  const notesByCell = new Map<string, EditorNote>();
  for (const n of eng.currentSong.notes) {
    const key = `${n.string}|${n.measure}|${noteStep(n)}`;
    if (!notesByCell.has(key)) notesByCell.set(key, n);
  }

  for (let stringNum = 1; stringNum <= 6; stringNum++) {
    const row = document.createElement('div');
    row.className = 'matrix-string-row';
    row.dataset.string = stringNum.toString();

    const totalSteps = eng.currentSong.measures * STEPS_PER_MEASURE;
    for (let s = 1; s <= totalSteps; s++) {
      const measure = Math.floor((s - 1) / STEPS_PER_MEASURE) + 1;
      const step = ((s - 1) % STEPS_PER_MEASURE) + 1;
      const beatInMeasure = beatFromStep(step);

      const cell = document.createElement('div');
      cell.className = 'matrix-beat-cell';
      if (step === 1) cell.classList.add('measure-start');
      if (step % STEPS_PER_BEAT === 1) cell.classList.add('beat-start');
      cell.dataset.string = stringNum.toString();
      cell.dataset.measure = measure.toString();
      cell.dataset.beat = beatInMeasure.toString();
      cell.dataset.step = step.toString();
      cell.setAttribute('role', 'button');
      cell.tabIndex = stringNum === 1 && s === 1 ? 0 : -1;
      cell.title = `Cuerda ${stringNum} · Compás ${measure} · pulso ${beatInMeasure}.${((step - 1) % 4) + 1}`;

      const existingNote = notesByCell.get(`${stringNum}|${measure}|${step}`);

      cell.setAttribute('aria-label', `${cell.title}${existingNote ? `, traste ${existingNote.fret}, dedo ${existingNote.finger}` : ', vacía'}`);

      if (existingNote) {
        const chip = document.createElement('div');
        chip.className = fingerChipClass(existingNote.finger);
        chip.textContent = existingNote.fret.toString();
        if (existingNote.finger) {
          const badge = document.createElement('span');
          badge.className = 'note-finger';
          badge.textContent = String(existingNote.finger);
          chip.appendChild(badge);
        }
        chip.title = `Traste ${existingNote.fret} · ${noteDurationSteps(existingNote)}/16`;
        chip.style.width = `${Math.max(STEP_CELL_PX - 4, noteDurationSteps(existingNote) * STEP_CELL_PX - 4)}px`;
        chip.style.zIndex = '2';
        cell.appendChild(chip);
      }

      cell.addEventListener('click', (e) => {
        eng.handleCellClick(cell, stringNum, measure, beatInMeasure, step, e);
      });

      row.appendChild(cell);
    }

    matrix.appendChild(row);
  }

  eng.ensurePlayhead();
  eng.renderChordBlocks();
}

export function renderChordBlocks(eng: SongEditor): void {
  const track = document.getElementById('chord-lane-track');
  if (!track) return;

  track.replaceChildren();
  const beatWidth = STEP_CELL_PX * STEPS_PER_BEAT;
  // Sin ancho propio la pista no se desplaza hasta los últimos compases.
  track.style.width = `${eng.currentSong.measures * 4 * beatWidth}px`;

  eng.currentSong.chords.forEach(chord => {
    const startBeatTotal = (chord.measure - 1) * 4 + (chord.beat - 1);
    const leftPx = startBeatTotal * beatWidth;
    const durationBeats = (chord as unknown as { durationBeats?: number }).durationBeats || chord.duration || 4;
    const widthPx = durationBeats * beatWidth;

    const block = document.createElement('button');
    block.type = 'button';
    block.className = 'grid-chord-block';
    block.style.left = `${leftPx}px`;
    block.style.width = `${widthPx - 6}px`;
    block.style.background = sanitizeCssColor(chord.color);
    block.textContent = chord.chord;
    block.title = `Acorde ${chord.chord} (Compás ${chord.measure})`;

    block.addEventListener('click', (e) => {
      e.stopPropagation();
      guitarAudio.playChord(chord.chord);
      eng.promptAddChord(chord.measure, chord.beat);
    });

    track.appendChild(block);
  });
}

export function handleCellClick(eng: SongEditor, cell: HTMLElement, stringNum: number, measure: number, beat: number, step: number, _event: MouseEvent): void {
  eng.selectedCell = { string: stringNum, measure, beat, step, cellElement: cell };

  const existingNote = eng.currentSong.notes.find(
    n => n.string === stringNum && n.measure === measure && noteStep(n) === step
  );

  if (eng.currentSong.mode === 'chords') {
    eng.promptAddChord(measure, beat);
    return;
  }

  const modal = document.getElementById('note-selector-modal') as HTMLDialogElement | null;
  if (!modal) return;

  const rect = cell.getBoundingClientRect();
  modal.style.top = `${Math.min(window.innerHeight - 320, rect.bottom + 10)}px`;
  modal.style.left = `${Math.min(window.innerWidth - 340, Math.max(20, rect.left - 100))}px`;

  if (existingNote) {
    eng.selectedFret = existingNote.fret;
    eng.selectedFinger = existingNote.finger;
    eng.selectedNoteDuration = noteDurationSteps(existingNote);
  } else {
    eng.selectedFret = 3;
    eng.selectedFinger = 1;
  }

  document.querySelectorAll<HTMLElement>('.fret-select-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.fret || '0') === eng.selectedFret);
  });

  document.querySelectorAll<HTMLElement>('.finger-select-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.finger || '0') === eng.selectedFinger);
  });

  document.querySelectorAll<HTMLElement>('.duration-select-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.duration || '0') === eng.selectedNoteDuration);
  });

  if (!modal.open) modal.showModal();
  modal.querySelector<HTMLElement>('.fret-select-btn.active')?.focus();
}

export function applySelectedNote(eng: SongEditor): void {
  if (!eng.selectedCell) return;
  const { string, measure, beat, step } = eng.selectedCell;

  eng.currentSong.notes = eng.currentSong.notes.filter(
    n => !(n.string === string && n.measure === measure && noteStep(n) === step)
  );

  const newNote: EditorNote = {
    id: Date.now(),
    measure,
    beat,
    step,
    duration: eng.selectedNoteDuration,
    string,
    fret: eng.selectedFret,
    finger: eng.selectedFinger
  };
  eng.currentSong.notes.push(newNote);

  guitarAudio.playString(string, eng.selectedFret);

  const modal = document.getElementById('note-selector-modal') as HTMLDialogElement | null;
  const wasOpen = modal?.open;

  eng.renderGrid();
  eng.updateStats();
  eng.saveToStorage();
  // Cerrar después de redibujar: el foco vuelve a la celda nueva.
  if (wasOpen) modal?.close();
}

export function deleteSelectedNote(eng: SongEditor): void {
  if (!eng.selectedCell) return;
  const { string, measure, step } = eng.selectedCell;

  eng.currentSong.notes = eng.currentSong.notes.filter(
    n => !(n.string === string && n.measure === measure && noteStep(n) === step)
  );

  const modal = document.getElementById('note-selector-modal') as HTMLDialogElement | null;
  const wasOpen = modal?.open;

  eng.renderGrid();
  eng.updateStats();
  eng.saveToStorage();
  // Cerrar después de redibujar: el foco vuelve a la celda nueva.
  if (wasOpen) modal?.close();
}

export function promptAddChord(eng: SongEditor, measure: number, beat: number): void {
  const dialog = document.getElementById('chord-picker') as HTMLDialogElement | null;
  const options = dialog?.querySelector<HTMLElement>('[data-chord-options]');
  const position = dialog?.querySelector<HTMLElement>('[data-chord-position]');
  const remove = dialog?.querySelector<HTMLButtonElement>('[data-chord-remove]');
  if (!dialog || !options || !position || !remove || dialog.open) return;

  const current = eng.currentSong.chords.find(c => c.measure === measure && c.beat === beat);
  const place = (name: string | null): void => {
    eng.currentSong.chords = eng.currentSong.chords.filter(c => c !== current);
    if (name) {
      eng.currentSong.chords.push({
        id: Math.max(0, ...eng.currentSong.chords.map(c => c.id)) + 1,
        measure,
        beat,
        chord: name,
        duration: current?.duration ?? 4,
        color: chordColor(name)
      });
      guitarAudio.playChord(name);
    }
    eng.renderChordBlocks();
    eng.updateStats();
    eng.saveToStorage();
  };

  position.textContent = `Compás ${measure}, pulso ${beat}`;
  remove.hidden = !current;
  options.replaceChildren(...Object.keys(CHORD_COLORS).map(name => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-secondary';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(current?.chord === name));
    button.addEventListener('click', () => {
      place(name);
      dialog.close();
    });
    return button;
  }));
  dialog.returnValue = '';
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'remove') place(null);
  }, { once: true });
  dialog.showModal();
}

export function clearAllPlacedItems(eng: SongEditor): void {
  eng.currentSong.notes = [];
  eng.currentSong.chords = [];
  eng.renderGrid();
  eng.updateStats();
  eng.saveToStorage();
}

export function updateStats(eng: SongEditor): void {
  const notesCount = document.getElementById('editor-notes-count');
  const chordsCount = document.getElementById('editor-chords-count');
  const durationCount = document.getElementById('editor-duration-count');

  if (notesCount) notesCount.textContent = eng.currentSong.notes.length.toString();
  if (chordsCount) chordsCount.textContent = eng.currentSong.chords.length.toString();

  const lastStep = lastContentStepIndex(eng.currentSong);
  const steps = lastStep < 0 ? 0 : lastStep + 1;
  const totalSeconds = (steps * (60 / eng.currentSong.bpm)) / STEPS_PER_BEAT;
  if (durationCount) durationCount.textContent = `${totalSeconds.toFixed(1)}s`;
}
