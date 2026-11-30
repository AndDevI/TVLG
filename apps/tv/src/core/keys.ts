/**
 * Normalização das teclas do controle remoto.
 * KeyboardEvent.key só existe a partir do Chromium 51; no webOS 3.x o controle
 * informa apenas keyCode. 461 = Voltar no webOS (com disableBackHistoryAPI=true).
 */
export type NavKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';

const BY_CODE: { [code: number]: NavKey } = {
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down',
  13: 'ok',
  461: 'back',
  27: 'back',
};

const BY_KEY: { [key: string]: NavKey } = {
  ArrowLeft: 'left',
  ArrowUp: 'up',
  ArrowRight: 'right',
  ArrowDown: 'down',
  Enter: 'ok',
  Escape: 'back',
  GoBack: 'back',
  BrowserBack: 'back',
};

export function navKey(e: { keyCode?: number; key?: string }, inTextField = false): NavKey | null {
  const code = typeof e.keyCode === 'number' ? e.keyCode : 0;
  if (code && BY_CODE[code]) return BY_CODE[code];
  if (e.key && BY_KEY[e.key]) return BY_KEY[e.key];
  // Backspace como "Voltar" só fora de campos de texto (atalho de teste no navegador).
  if (!inTextField && (code === 8 || e.key === 'Backspace')) return 'back';
  return null;
}
