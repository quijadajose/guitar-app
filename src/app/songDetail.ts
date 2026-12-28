import { gameplayEngine } from '../components/gameplay';
import { readNotationView, writeNotationView } from '../notation/notationPreference';
import { queueGameplaySong, recallSong } from '../screens';
import { STEPS_PER_BEAT, lastContentStepIndex } from '../rhythm';
import { soundProbeSong } from '../songs/soundProbe';
import { closeOnBackdrop } from '../a11y';
import { paintSpeedRange } from '../speedRange';
import type { SongProject } from '../types/editor.types';
import type { GameplaySessionMode } from '../types/gameplay.types';
import type { GuitarApp } from '../app';

/** Texto comparable: sin mayúsculas ni tildes. */
export function searchKey(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function formatDuration(song: SongProject): string {
  const beats = song.mode === 'chords'
    ? Math.max(0, ...song.chords.map(c => (c.measure - 1) * 4 + c.beat - 1 + (c.duration || 4)))
    : (lastContentStepIndex(song) + 1) / STEPS_PER_BEAT;
  const seconds = Math.round((beats * 60) / (song.bpm || 90));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

let chosen: { eng: GuitarApp; song: SongProject; onPlay?: () => void } | null = null;
let bound = false;

function play(mode: GameplaySessionMode): void {
  if (!chosen) return;
  const { eng, song, onPlay } = chosen;
  onPlay?.();
  gameplayEngine.requestedSessionMode = mode;
  const range = document.getElementById('detail-speed-range') as HTMLInputElement | null;
  gameplayEngine.requestedSpeed = range ? Number(range.value) / 100 : null;
  queueGameplaySong(song);
  eng.switchScreen(song.mode === 'chords' ? 'chords' : 'notes');
}

function bind(dialog: HTMLDialogElement): void {
  if (bound) return;
  bound = true;
  closeOnBackdrop(dialog);
  dialog.querySelector('#detail-speed-range')?.addEventListener('input', () => paintSpeed(dialog));
  dialog.addEventListener('change', event => {
    const value = (event.target as HTMLInputElement).value;
    if (value === 'sheet' || value === 'fretboard') writeNotationView(value);
  });
  dialog.querySelectorAll<HTMLButtonElement>('[data-detail-play]').forEach(button => {
    button.addEventListener('click', () => {
      dialog.close();
      play(button.dataset.detailPlay === 'practice' ? 'practice' : 'performance');
    });
  });
}

/** Con otra velocidad no se puntúa: Practicar pasa a ser la acción principal. */
function paintSpeed(dialog: HTMLDialogElement): void {
  const range = dialog.querySelector<HTMLInputElement>('#detail-speed-range');
  const value = dialog.querySelector('#detail-speed-value');
  const perform = dialog.querySelector('[data-detail-play="performance"]');
  const practice = dialog.querySelector('[data-detail-play="practice"]');
  if (!range || !value || !perform || !practice) return;
  const changed = range.value !== '100';
  value.textContent = `${range.value} %`;
  paintSpeedRange(range);
  perform.textContent = changed ? 'Interpretar: siempre al 100 %' : 'Interpretar: un intento con puntaje';
  practice.textContent = changed ? `Practicar al ${range.value} %` : 'Practicar: con bucle y velocidad';
  perform.classList.toggle('btn-primary', !changed);
  perform.classList.toggle('btn-secondary', changed);
  practice.classList.toggle('btn-primary', changed);
  practice.classList.toggle('btn-secondary', !changed);
}

/** Ficha previa a tocar: datos de la canción, vista y modo. */
export function openSongDetail(eng: GuitarApp, song: SongProject, onPlay?: () => void): void {
  const dialog = document.getElementById('song-detail') as HTMLDialogElement | null;
  const title = dialog?.querySelector<HTMLElement>('#song-detail-title');
  const meta = dialog?.querySelector<HTMLElement>('[data-detail-meta]');
  const view = dialog?.querySelector<HTMLElement>('[data-detail-view]');
  if (!dialog || !title || !meta || !view || dialog.open) return;
  bind(dialog);
  chosen = { eng, song, onPlay };

  const count = song.mode === 'chords' ? `${song.chords.length} acordes` : `${song.notes.length} notas`;
  title.textContent = song.title;
  meta.textContent = `${song.bpm} BPM · ${count} · ${formatDuration(song)}`;
  // La partitura solo existe para las canciones de notas.
  view.hidden = song.mode === 'chords';
  dialog.querySelectorAll<HTMLInputElement>('input[name="detail-view"]').forEach(input => {
    input.checked = input.value === readNotationView();
  });
  const range = dialog.querySelector<HTMLInputElement>('#detail-speed-range');
  if (range) range.value = '100';
  paintSpeed(dialog);
  dialog.showModal();
}

/** Atajo a la última canción que se tocó. */
export function renderContinueCard(eng: GuitarApp): void {
  const card = document.getElementById('continue-card') as HTMLButtonElement | null;
  const title = card?.querySelector<HTMLElement>('[data-continue-title]');
  if (!card || !title) return;
  const last = recallSong('notes') ?? recallSong('chords');
  card.hidden = !last || last.title === soundProbeSong.title;
  if (!last) return;
  title.textContent = `${last.title} · ${last.bpm} BPM`;
  card.onclick = () => openSongDetail(eng, last);
}
