import { gameplayEngine } from '../components/gameplay';
import { readGuide, writeGuide } from '../guidePreference';
import { applyNoteNaming, readNotationView, readNoteNaming, writeNotationView, writeNoteNaming } from '../notation/notationPreference';
import { demoSheetProject } from './helpers';
import type { GuitarApp } from '../app';

/** Cambia entre mástil y partitura sin recargar la canción: se sigue desde donde quedó. */
function showView(app: GuitarApp): void {
  const view = document.getElementById('view-notes');
  if (!view) return;
  const sheet = readNotationView() === 'sheet';
  view.classList.toggle('is-sheet', sheet);
  if (sheet) {
    const project = gameplayEngine.loadedProject ?? demoSheetProject(gameplayEngine.notesTrack, gameplayEngine.songTitle);
    void app.loadSheet().then(({ renderSheet }) => renderSheet(project));
  } else {
    void app.loadedSheet?.then(({ clearSheet }) => clearSheet());
    if (!view.querySelector('.game-note-capsule')) gameplayEngine.buildDOMNotes();
    gameplayEngine.renderFrame();
  }
  gameplayEngine.updatePauseSpeed();
}

/** Vista, guía y nombre de las notas, editables desde la pausa. */
export function setupPauseOptions(app: GuitarApp): void {
  const box = document.getElementById('pause-options');
  if (!box) return;

  const sync = (): void => {
    const current: Record<string, string> = {
      'pause-view': readNotationView(),
      'pause-guide': readGuide(),
      'pause-naming': readNoteNaming()
    };
    box.querySelectorAll<HTMLInputElement>('input').forEach(input => {
      input.checked = current[input.name] === input.value;
    });
    const viewRow = document.getElementById('pause-view');
    // La partitura solo existe para las canciones de notas.
    if (viewRow) viewRow.hidden = gameplayEngine.mode !== 'notes';
  };

  box.addEventListener('change', event => {
    const { name, value } = event.target as HTMLInputElement;
    if (name === 'pause-view' && (value === 'fretboard' || value === 'sheet')) {
      writeNotationView(value);
      showView(app);
    } else if (name === 'pause-guide' && (value === 'karaoke' || value === 'line' || value === 'none')) {
      writeGuide(value);
    } else if (name === 'pause-naming' && (value === 'solfege' || value === 'letters')) {
      writeNoteNaming(value);
      applyNoteNaming(value);
      gameplayEngine.updateUI();
    }
  });

  window.addEventListener('pause-open', sync);
  window.addEventListener('guide-change', sync);
}
