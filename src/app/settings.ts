import { bindAccount } from '../screens/account';
import { applyNoteNaming, readNotationView, readNoteNaming, writeNotationView, writeNoteNaming } from '../notation/notationPreference';
import { readTheme, writeTheme } from '../theme';
import { applyGuide, readGuide, writeGuide } from '../guidePreference';
import { readSessionMode, writeSessionMode } from './sessionPreference';
import { gameplayEngine } from '../components/gameplay';
import { sessionCalibrator } from '../components/calibration';
import type { GuitarApp } from '../app';

export function setupAccount(): void {
  bindAccount();
}

/** Modal de ajustes: se abre desde el engranaje en cualquier pantalla. */
export function setupSettings(eng: GuitarApp): void {
  const dialog = document.getElementById('settings-dialog') as HTMLDialogElement | null;
  if (!dialog) return;

  const current: Record<string, () => string> = {
    theme: readTheme,
    view: readNotationView,
    session: readSessionMode,
    guide: readGuide,
    naming: readNoteNaming
  };

  const apply: Record<string, (value: string) => void> = {
    theme: value => {
      if (value === 'system' || value === 'dark' || value === 'light') writeTheme(value);
    },
    view: value => {
      if (value === 'fretboard' || value === 'sheet') writeNotationView(value);
    },
    session: value => {
      if (value !== 'practice' && value !== 'performance') return;
      writeSessionMode(value);
      // En un duelo el modo lo fija la partida.
      if (!gameplayEngine.isVersusActive && !gameplayEngine.isLocalHotseat) gameplayEngine.setSessionMode(value);
    },
    guide: value => {
      if (value === 'karaoke' || value === 'line' || value === 'none') writeGuide(value);
    },
    naming: value => {
      if (value !== 'solfege' && value !== 'letters') return;
      writeNoteNaming(value);
      applyNoteNaming(value);
    }
  };

  let viewOnOpen = readNotationView();

  const open = (): void => {
    if (dialog.open) return;
    // Que la canción no siga corriendo detrás del modal.
    sessionCalibrator.abort();
    gameplayEngine.cancelCountdown();
    if (gameplayEngine.isPlaying) gameplayEngine.pausePlaying();
    viewOnOpen = readNotationView();
    dialog.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(input => {
      input.checked = current[input.name]?.() === input.value;
    });
    dialog.showModal();
  };

  applyNoteNaming();
  applyGuide();

  dialog.querySelector('[data-open-shortcuts]')?.addEventListener('click', () => {
    dialog.close();
    (document.getElementById('shortcuts-dialog') as HTMLDialogElement | null)?.showModal();
  });

  document.querySelectorAll<HTMLElement>('[data-open-settings]').forEach(button => {
    button.addEventListener('click', event => {
      event.stopPropagation();
      open();
    });
  });
  dialog.addEventListener('change', event => {
    const input = event.target as HTMLInputElement;
    apply[input.name]?.(input.value);
  });
  // Clic en el velo: cerrar.
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (readNotationView() !== viewOnOpen) eng.reloadNotesView();
  });
}
