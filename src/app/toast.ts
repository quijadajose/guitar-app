const VISIBLE_MS = 7000;

let timer = 0;

/** Aviso breve al pie, con una acción opcional (por ejemplo «Deshacer»). */
export function showToast(message: string, action?: { label: string; run: () => void }): void {
  const toast = document.getElementById('toast');
  const text = toast?.querySelector<HTMLElement>('[data-toast-text]');
  const button = toast?.querySelector<HTMLButtonElement>('[data-toast-action]');
  if (!toast || !text || !button) return;

  const hide = (): void => {
    window.clearTimeout(timer);
    toast.hidden = true;
  };

  window.clearTimeout(timer);
  text.textContent = message;
  button.hidden = !action;
  button.textContent = action?.label ?? '';
  button.onclick = () => {
    hide();
    action?.run();
  };
  toast.hidden = false;
  timer = window.setTimeout(hide, VISIBLE_MS);
}
