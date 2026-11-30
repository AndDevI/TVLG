import { h, toggleClass } from '../core/dom';

/**
 * Orbe do Jarvis — decorativo, sem IA (plano §3.5).
 * Só CSS + SVG estático; tudo que anima é transform/opacity (camada de
 * composição). Níveis ECO/BALANCED/FULL são classes no <html> (ver orb.css).
 * Estados: idle (padrão), focus, launching, error.
 */
export type OrbState = 'idle' | 'focus' | 'launching' | 'error';

const RING_A =
  '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="jarvisOrbA" x1="0" y1="0" x2="1" y2="1">' +
  '<stop offset="0" class="orb-stop-purple"/><stop offset=".55" class="orb-stop-purple-soft"/><stop offset="1" class="orb-stop-gold"/>' +
  '</linearGradient></defs><circle cx="100" cy="100" r="92" fill="none" stroke="url(#jarvisOrbA)" stroke-width="3" stroke-linecap="round" stroke-dasharray="380 198"/></svg>';

const RING_B =
  '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="none" class="orb-ring-b-stroke" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 11"/></svg>';

export type OrbView = { el: HTMLElement; set: (s: OrbState) => void };

export function buildOrb(): OrbView {
  const ringA = h('div', { class: 'orb-layer orb-ring orb-ring-a orb-anim' });
  ringA.innerHTML = RING_A;
  const ringB = h('div', { class: 'orb-layer orb-ring orb-ring-b orb-anim' });
  ringB.innerHTML = RING_B;

  const el = h('div', { class: 'orb', role: 'img', 'aria-label': 'Orbe do Jarvis' }, [
    h('div', { class: 'orb-layer orb-glow orb-anim' }),
    ringA,
    ringB,
    h('div', { class: 'orb-layer orb-core orb-anim' }, [h('div', { class: 'orb-core-shine' })]),
    h('div', { class: 'orb-layer orb-spark-track orb-anim' }, [h('div', { class: 'orb-spark' })]),
    h('div', { class: 'orb-layer orb-burst' }),
    h('div', { class: 'orb-layer orb-error-ring' }),
  ]);

  let state: OrbState = 'idle';
  let timer: number | null = null;

  function set(next: OrbState): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    // Reinicia animações de disparo único (burst/erro) com reflow forçado.
    toggleClass(el, 'is-launching', false);
    toggleClass(el, 'is-error', false);
    if (next === 'launching' || next === 'error') void el.offsetWidth;
    toggleClass(el, 'is-focus', next === 'focus');
    toggleClass(el, 'is-launching', next === 'launching');
    toggleClass(el, 'is-error', next === 'error');
    state = next;
    if (next === 'launching' || next === 'error') {
      timer = window.setTimeout(function () {
        timer = null;
        if (state === next) set('idle');
      }, 1400);
    }
  }

  return { el, set };
}
