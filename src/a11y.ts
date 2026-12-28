/** Selectores de opciones que marcan la elegida solo con una clase. */
const TOGGLES = [
  '.song-tab-btn', '.mode-tab-btn', '.diff-chip', '.editor-mode-btn',
  '.fret-select-btn', '.finger-select-btn', '.duration-select-btn', '.tuner-peg-badge'
].join(',');

/** Refleja la clase «active» en aria-pressed para que los lectores de pantalla la anuncien. */
export function syncPressedState(root: ParentNode = document): void {
  const paint = (el: Element): void => {
    el.setAttribute('aria-pressed', String(el.classList.contains('active')));
  };
  root.querySelectorAll(TOGGLES).forEach(paint);
  new MutationObserver(records => {
    for (const { target } of records) {
      if (target instanceof Element && target.matches(TOGGLES)) paint(target);
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
}

/** Lleva el foco al título de la vista, sin desplazarla. */
export function focusHeading(view: HTMLElement): void {
  const target = view.querySelector<HTMLElement>('h1:not([hidden]), h2:not([hidden])') ?? view;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/** Cierra un diálogo al pulsar fuera de su contenido. */
export function closeOnBackdrop(dialog: HTMLDialogElement, close: () => void = () => dialog.close()): void {
  let startedOutside = false;
  dialog.addEventListener('pointerdown', event => {
    startedOutside = event.target === dialog;
  });
  dialog.addEventListener('click', event => {
    if (startedOutside && event.target === dialog) close();
  });
}
