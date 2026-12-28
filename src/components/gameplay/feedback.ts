import { chordDiagram } from '../chordDiagram';
import { chordFingering } from '../../game/chordShapes';
import type { GameplayEngine } from '../gameplay';

export function triggerMultiplierPopup(eng: GameplayEngine): void {
  const activeViewId = eng.mode === 'notes' ? '#view-notes' : '#view-chords';
  const multBox = document.querySelector(`${activeViewId} .hud-multiplier-box`);
  if (multBox) {
    multBox.classList.add('multiplier-up');
    setTimeout(() => multBox.classList.remove('multiplier-up'), 380);
  }
}

export function spawnTimingLabel(eng: GameplayEngine, deltaSeconds: number): void {
  const perfect = 0.12;
  let text = 'PERFECTO';
  let kind = 'timing-perfect';
  if (deltaSeconds < -perfect) {
    text = 'ADELANTADO';
    kind = 'timing-early';
  } else if (deltaSeconds > perfect) {
    text = 'ATRASADO';
    kind = 'timing-late';
  }
  eng.spawnScoreParticle(text, false, kind);
}

export function spawnScoreParticle(eng: GameplayEngine, text: string, isMiss: boolean = false, extraClass: string = ''): void {
  const activeViewId = eng.mode === 'notes' ? '#view-notes' : '#view-chords';
  const container = document.querySelector(`${activeViewId}.is-sheet #sheet-stage`)
    ?? document.querySelector(`${activeViewId} .fretboard-canvas-container`);
  if (!container) return;

  const particle = document.createElement('div');
  particle.className = `hit-score-particle ${isMiss ? 'particle-miss' : ''} ${extraClass}`.trim();
  particle.textContent = text;
  particle.style.left = '35%';
  particle.style.top = extraClass ? '58%' : isMiss ? '42%' : '38%';
  container.appendChild(particle);

  setTimeout(() => {
    particle.remove();
  }, 850);
}

function paintGuide(selector: string, name: string): void {
  const figure = document.querySelector<HTMLElement>(selector);
  if (!figure) return;
  figure.hidden = !name;
  if (!name) return;
  figure.querySelector('[data-chord-name]')!.textContent = name;
  figure.querySelector('[data-chord-info]')!.textContent = chordFingering(name);
  figure.querySelector('[data-chord-shape]')!.replaceChildren(chordDiagram(name));
}

/** Diagrama grande del acorde actual y del que viene después (el siguiente distinto). */
export function updateHudChordCard(eng: GameplayEngine, chordName: string): void {
  eng.currentActiveChordName = chordName;
  const after = eng.chordsTrack.find(c => c.time > eng.currentTime && c.chord !== chordName);
  paintGuide('.chord-guide-now', chordName);
  paintGuide('.chord-guide-next', after?.chord ?? '');
}
