/**
 * O layout é desenhado em 1920×1080 com 1rem = 16px. Ajustamos o font-size do
 * <html> para o viewport real (1280×720, 1920×1080 ou o que a TV reportar),
 * mantendo proporção 16:9 — texto continua nítido (sem transform: scale).
 */
export const REF_W = 1920;
export const REF_H = 1080;

export function rootFontSize(width: number, height: number): number {
  if (!(width > 0) || !(height > 0)) return 16;
  const k = Math.min(width / REF_W, height / REF_H);
  return Math.round(16 * k * 1000) / 1000;
}

export function applyScale(win: Window): void {
  const px = rootFontSize(win.innerWidth, win.innerHeight);
  win.document.documentElement.style.fontSize = px + 'px';
}
