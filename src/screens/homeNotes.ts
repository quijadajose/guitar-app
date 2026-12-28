/** Notas que suben por el fondo de la portada y se apartan del puntero. */
export interface FloatingNote {
  x: number;
  y: number;
  /** Empujón que le queda del puntero; se va frenando. */
  vx: number;
  vy: number;
  /** Subida, en píxeles por segundo. */
  rise: number;
  size: number;
  phase: number;
  glyph: string;
}

export interface Point {
  x: number;
  y: number;
}

const GLYPHS = ['♪', '♫', '♩', '♬'];
const REACH = 120;
const PUSH = 1800;

export function createNote(width: number, height: number, atBottom = true): FloatingNote {
  return {
    x: Math.random() * width,
    y: atBottom ? height + 40 : Math.random() * height,
    vx: 0,
    vy: 0,
    rise: 18 + Math.random() * 30,
    size: 18 + Math.random() * 26,
    phase: Math.random() * Math.PI * 2,
    glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
  };
}

/** Avanza una nota; devuelve false cuando ya salió por arriba. */
export function stepNote(note: FloatingNote, dt: number, width: number, pointer: Point | null): boolean {
  if (pointer) {
    const dx = note.x - pointer.x;
    const dy = note.y - pointer.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < REACH) {
      const force = (1 - distance / REACH) * PUSH * dt;
      note.vx += (dx / distance) * force;
      note.vy += (dy / distance) * force;
    }
  }
  const friction = Math.exp(-2.5 * dt);
  note.vx *= friction;
  note.vy *= friction;
  note.x = Math.max(0, Math.min(width, note.x + note.vx * dt));
  note.y += (note.vy - note.rise) * dt;
  note.phase += dt;
  return note.y > -40;
}

/** Aparece abajo y se desvanece al llegar arriba. */
export function noteOpacity(y: number, height: number): number {
  const fadeIn = (height + 40 - y) / (height * 0.15);
  const fadeOut = y / (height * 0.45);
  return Math.max(0, Math.min(1, fadeIn, fadeOut));
}

export function bindHomeNotes(): void {
  const view = document.getElementById('view-menu');
  const canvas = document.getElementById('home-notes') as HTMLCanvasElement | null;
  const ctx = canvas?.getContext('2d');
  if (!view || !canvas || !ctx) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let notes: FloatingNote[] = [];
  let pointer: Point | null = null;
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let color = '';

  const paint = (): void => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    for (const note of notes) {
      ctx.globalAlpha = 0.55 * noteOpacity(note.y, height);
      ctx.font = `${note.size}px system-ui, sans-serif`;
      ctx.fillText(note.glyph, note.x + Math.sin(note.phase) * 10, note.y);
    }
  };

  const tick = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    notes = notes.map(note => (stepNote(note, dt, width, pointer) ? note : createNote(width, height)));
    paint();
    frame = requestAnimationFrame(tick);
  };

  /** Solo dibuja mientras la portada está a la vista. */
  const sync = (): void => {
    cancelAnimationFrame(frame);
    if (!view.classList.contains('view-active') || still.matches) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    width = view.clientWidth;
    height = view.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.textAlign = 'center';
    color = getComputedStyle(view).getPropertyValue('--accent').trim();
    const count = Math.max(14, Math.min(34, Math.round((width * height) / 34000)));
    if (notes.length !== count) notes = Array.from({ length: count }, () => createNote(width, height, false));
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  window.addEventListener('pointermove', event => {
    const box = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  }, { passive: true });
  const release = (): void => { pointer = null; };
  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') release();
  });

  new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(sync).observe(view);
  window.addEventListener('theme-change', sync);
  still.addEventListener('change', sync);
}
