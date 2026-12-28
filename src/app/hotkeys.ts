import { gameplayEngine } from '../components/gameplay';
import { sessionCalibrator } from '../components/calibration';
import { readGuide, writeGuide, type GameGuide } from '../guidePreference';
import type { GuitarApp } from '../app';

const SCREENS_BY_NUMBER: Record<string, string> = { '1': 'menu', '2': 'songs', '3': 'tuner', '4': 'vs', '5': 'editor' };
const GUIDES: GameGuide[] = ['karaoke', 'line', 'none'];

const click = (selector: string): void => document.querySelector<HTMLElement>(selector)?.click();

function openShortcutHelp(): void {
  const dialog = document.getElementById('shortcuts-dialog') as HTMLDialogElement | null;
  if (!dialog || dialog.open) return;
  if (gameplayEngine.isPlaying) gameplayEngine.pausePlaying();
  dialog.showModal();
}

/** Atajos sueltos, sin Ctrl ni Alt. Devuelve true si la tecla se usó. */
function runShortcut(eng: GuitarApp, key: string, onGameplay: boolean, target: HTMLElement | null): boolean {
  if (key === '?') {
    openShortcutHelp();
    return true;
  }
  if (key === ',') {
    click('[data-open-settings]');
    return true;
  }
  if (key === 'f') {
    click('#btn-fullscreen');
    return true;
  }
  if (!onGameplay) {
    // El editor usa los números para escribir trastes.
    const screen = SCREENS_BY_NUMBER[key];
    if (!screen || eng.currentScreenId === 'editor') return false;
    eng.switchScreen(screen);
    return true;
  }

  const game = gameplayEngine;
  if (sessionCalibrator.isActive || game.isCountingDown) return false;
  const paused = document.getElementById('gameplay-pause-overlay')?.hidden === false;
  const duel = game.isVersusActive || game.isLocalHotseat;

  if (key === 'g') {
    writeGuide(GUIDES[(GUIDES.indexOf(readGuide()) + 1) % GUIDES.length]);
    return true;
  }
  if (key === 's' && paused) {
    click('#pause-exit-btn');
    return true;
  }
  if (duel) return false;
  if (key === 'r' && paused) {
    click('#pause-restart-btn');
    return true;
  }
  if (key === 'm' && !game.isPlaying) {
    game.setSessionMode(game.sessionMode === 'practice' ? 'performance' : 'practice');
    game.updateUI();
    game.updatePauseSpeed();
    return true;
  }
  if (key === 'b' && game.sessionMode === 'practice') {
    game.toggleLoop();
    return true;
  }
  const step = key === 'ArrowUp' || key === '+' ? 0.1 : key === 'ArrowDown' || key === '-' ? -0.1 : 0;
  // En pleno intento con puntaje no: una tecla sin querer lo anularía.
  if (!step || (game.isPlaying && game.sessionMode === 'performance')) return false;
  // Con el foco en un slider, las flechas ya lo mueven.
  if (target?.matches('input[type="range"], input[type="radio"], [role="slider"]')) return false;
  if (document.getElementById('view-notes')?.matches('.view-active.is-sheet')) return false;
  const percent = Math.round(game.speedMultiplier * 100) + step * 100;
  game.setSpeedFromPause(Math.max(25, Math.min(150, percent)) / 100);
  return true;
}

export function setupHotkeys(eng: GuitarApp): void {
  window.addEventListener('keydown', (e) => {
    // El slider de velocidad no es «escribir»: después de moverlo los atajos siguen.
    const typing = (e.target as HTMLElement | null)?.closest?.('input:not([type="range"]):not([type="radio"]), textarea, select, [contenteditable="true"]');
    if (typing || e.defaultPrevented) return;
    // Espacio y Enter sobre un control enfocado son de ese control, no de la canción.
    const onControl = (e.target as HTMLElement | null)?.closest?.('button, a, summary, [role="button"], [role="slider"]');
    if (onControl && (e.key === ' ' || e.key === 'Enter')) return;
    // Con un modal abierto los atajos no tocan la canción de atrás.
    if (document.querySelector('dialog[open]')) return;

    if (e.key === '1' && e.altKey) eng.switchScreen('tuner');
    if (e.key === '2' && e.altKey) eng.switchScreen('songs');
    if (e.key === '3' && e.altKey) eng.switchScreen('chords');
    if (e.key === '4' && e.altKey) eng.switchScreen('editor');

    const onGameplay = eng.currentScreenId === 'notes' || eng.currentScreenId === 'chords';
    // Con Ctrl, Alt o Cmd la tecla es del navegador.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // La portada de entrada tapa la app.
    if (document.body.classList.contains('player-gate-open')) return;
    if (runShortcut(eng, e.key.length === 1 ? e.key.toLowerCase() : e.key, onGameplay, e.target as HTMLElement | null)) {
      e.preventDefault();
      return;
    }
    // En Face-Off la barra espaciadora lanza el ataque (versusLobby); no pausar a la vez.
    const spaceIsAttack = e.key === ' ' && gameplayEngine.isVersusActive && gameplayEngine.isFaceOffMode;
    if (onGameplay && !spaceIsAttack && (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === ' ')) {
      e.preventDefault();
      if (sessionCalibrator.isActive) {
        if (e.key === 'Escape') sessionCalibrator.skip();
        return;
      }
      if (gameplayEngine.isCountingDown) {
        gameplayEngine.cancelCountdown();
        return;
      }
      if (e.key === 'Escape') {
        if (gameplayEngine.isPlaying) gameplayEngine.pausePlaying();
        return;
      }
      gameplayEngine.togglePlay();
      return;
    }

    if (!e.altKey && !e.ctrlKey && !e.metaKey && gameplayEngine.isPlaying && onGameplay) {
      const keyMap: Record<string, number> = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 };
      if (keyMap[e.key]) {
        gameplayEngine.userPlayString(keyMap[e.key]);
      } else if (e.key === 'Enter') {
        if (gameplayEngine.mode === 'notes') {
          const upcoming = gameplayEngine.notesTrack.find(n => !n.hit && !n.missed && Math.abs(gameplayEngine.currentTime - n.time) <= 0.4);
          if (upcoming) {
            gameplayEngine.userPlayString(upcoming.string, upcoming.fret);
          }
        } else if (gameplayEngine.mode === 'chords') {
          const upcoming = gameplayEngine.chordsTrack.find(c => !c.hit && !c.missed && Math.abs(gameplayEngine.currentTime - c.time) <= 0.5);
          if (upcoming) {
            gameplayEngine.userPlayChord(upcoming.chord);
          } else if (gameplayEngine.currentActiveChordName) {
            gameplayEngine.userPlayChord(gameplayEngine.currentActiveChordName);
          }
        }
      }
    }
  });
}
