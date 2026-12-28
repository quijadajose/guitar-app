import { gameplayEngine } from '../components/gameplay';
import type { GuitarApp } from '../app';

export function setupNavigation(eng: GuitarApp): void {
  document.querySelectorAll<HTMLElement>('[data-target], [data-nav]').forEach(button => {
    button.addEventListener('click', (e) => {
      // El lobby del duelo maneja sus propios pasos atrás.
      if (e.defaultPrevented) return;
      e.preventDefault();
      const target = button.getAttribute('data-nav') ?? button.getAttribute('data-target');
      if (!target) return;
      const inGameplay = eng.currentScreenId === 'notes' || eng.currentScreenId === 'chords';
      const leaving = inGameplay && button.classList.contains('btn-back-menu');
      eng.switchScreen(leaving ? gameplayEngine.leaveGameplay() : target);
    });
  });

  eng.skipBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const currentIndex = eng.flowOrder.indexOf(eng.currentScreenId);
      const nextIndex = (currentIndex + 1) % eng.flowOrder.length;
      eng.switchScreen(eng.flowOrder[nextIndex]);
    });
  });

  window.addEventListener('hashchange', () => eng.checkHash());
  eng.setupSongPickerTabs();
}
