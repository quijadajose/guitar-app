/** Pinta la parte llena del slider de velocidad (CSS no puede leer su valor). */
export function paintSpeedRange(range: HTMLInputElement): void {
  const min = Number(range.min);
  const fill = ((Number(range.value) - min) / (Number(range.max) - min)) * 100;
  range.style.setProperty('--fill', `${fill}%`);
}
