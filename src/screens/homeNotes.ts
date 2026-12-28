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
  /** Cada nota tiene su tono: ni invisible ni del todo opaca. */
  alpha: number;
}

export interface Point {
  x: number;
  y: number;
}

const GLYPHS = ['♪', '♫', '♩', '♬'];
const REACH = 130;
/** Empuje y freno bajos: la nota se aparta flotando, sin salir disparada. */
const PUSH = 420;
const FRICTION = 1.4;
const BEAT_SECONDS = 60 / 90;
/** Cada doce pulsos (8 s), un par de notas late durante cuatro. */
const CYCLE_BEATS = 12;
const PLAYING_BEATS = 4;

export function createNote(width: number, height: number, atBottom = true): FloatingNote {
  return {
    x: Math.random() * width,
    y: atBottom ? height + 40 : Math.random() * height,
    vx: 0,
    vy: 0,
    rise: 18 + Math.random() * 30,
    size: 18 + Math.random() * 26,
    phase: Math.random() * Math.PI * 2,
    glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
    alpha: 0.25 + Math.random() * 0.55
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
  const friction = Math.exp(-FRICTION * dt);
  note.vx *= friction;
  note.vy *= friction;
  note.x = Math.max(0, Math.min(width, note.x + note.vx * dt));
  note.y += (note.vy - note.rise) * dt;
  note.phase += dt;
  return note.y > -40;
}

/** Latido de corazón: un golpe fuerte y otro más corto en cada pulso. */
export function beatScale(seconds: number): number {
  const t = (seconds % BEAT_SECONDS) / BEAT_SECONDS;
  const thump = (at: number, strength: number): number => strength * Math.exp(-(((t - at) / 0.06) ** 2));
  return 1 + thump(0.12, 0.35) + thump(0.38, 0.18);
}

/** Número de la tanda de latidos en curso, o null en el descanso. */
export function beatRound(seconds: number): number | null {
  const beats = seconds / BEAT_SECONDS;
  return beats % CYCLE_BEATS < PLAYING_BEATS ? Math.floor(beats / CYCLE_BEATS) : null;
}

/** Dos notas al azar de las que se ven bien y van a seguir en pantalla. */
export function pickBeaters(notes: FloatingNote[], height: number): FloatingNote[] {
  const visible = notes.filter(n => noteOpacity(n.y, height) > 0.9);
  return visible.sort(() => Math.random() - 0.5).slice(0, 2);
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
  let round: number | null = null;
  let beaters: FloatingNote[] = [];

  const paint = (): void => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    const current = beatRound(last / 1000);
    if (current !== round) {
      round = current;
      beaters = current === null ? [] : pickBeaters(notes, height);
    }
    for (const note of notes) {
      ctx.globalAlpha = note.alpha * noteOpacity(note.y, height);
      const size = beaters.includes(note) ? note.size * beatScale(last / 1000) : note.size;
      ctx.font = `${size}px system-ui, sans-serif`;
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
    ctx.textBaseline = 'middle';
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
