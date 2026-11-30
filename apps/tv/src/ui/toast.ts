import { h, setText, toggleClass } from '../core/dom';

export type ToastKind = 'info' | 'error';
export type ToastView = { el: HTMLElement; show: (msg: string, kind?: ToastKind, ms?: number) => void; hide: () => void };

export function buildToast(): ToastView {
  const text = h('span', { class: 'toast-text' });
  const el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }, [text]);
  let timer: number | null = null;

  function hide(): void {
    toggleClass(el, 'is-visible', false);
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }

  return {
    el,
    hide,
    show(msg, kind = 'info', ms = 3500) {
      setText(text, msg);
      toggleClass(el, 'is-error', kind === 'error');
      toggleClass(el, 'is-visible', true);
      if (timer !== null) clearTimeout(timer);
      timer = window.setTimeout(hide, ms);
    },
  };
}
