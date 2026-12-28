import { CHORD_SHAPES, chordFingering } from '../game/chordShapes';
import { fingerColor, onFingerColor } from '../design/colors';

const NS = 'http://www.w3.org/2000/svg';
const NUT = 34;
const FRET_WIDTH = 36;
const TOP = 10;
const GAP = 15;

function node(tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  if (text !== undefined) el.textContent = text;
  return el;
}

/** Diapasón acostado como el del juego: la 1ª cuerda arriba, los trastes hacia la derecha. */
export function chordDiagram(name: string): SVGElement {
  const svg = node('svg', {
    class: 'chord-diagram',
    viewBox: `0 0 ${NUT + FRET_WIDTH * 4} ${TOP * 2 + GAP * 5}`,
    role: 'img',
    'aria-label': `Acorde ${name}, ${chordFingering(name)}`
  });
  const bottom = TOP + GAP * 5;
  for (let fret = 0; fret <= 4; fret++) {
    const x = NUT + FRET_WIDTH * fret;
    svg.appendChild(node('line', { class: fret ? 'cd-fret' : 'cd-nut', x1: x, x2: x, y1: TOP, y2: bottom }));
  }
  const chord = CHORD_SHAPES[name];
  for (let string = 1; string <= 6; string++) {
    const y = TOP + GAP * (string - 1);
    svg.appendChild(node('line', { class: 'cd-string', x1: NUT, x2: NUT + FRET_WIDTH * 4, y1: y, y2: y }));
    svg.appendChild(node('text', { class: 'cd-number', x: 6, y: y + 4 }, String(string)));
    if (!chord) continue;
    const fret = chord.frets[6 - string];
    const finger = chord.fingers[6 - string];
    if (fret === null || fret === 0) {
      svg.appendChild(node('text', { class: 'cd-mark', x: 21, y: y + 4 }, fret === null ? '×' : '○'));
      continue;
    }
    const x = NUT + FRET_WIDTH * (fret - 0.5);
    const dot = node('circle', { cx: x, cy: y, r: 7 });
    dot.style.fill = fingerColor(finger);
    const label = node('text', { class: 'cd-finger', x, y: y + 3.5 }, String(finger));
    label.style.fill = onFingerColor(finger);
    svg.append(dot, label);
  }
  return svg;
}
