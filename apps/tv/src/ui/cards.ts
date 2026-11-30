import { h, setText, svgIcon } from '../core/dom';
import type { LastLaunched } from '../services/settings';
import { ICONS } from './icons';

/**
 * Três cartões com estados HONESTOS (plano §0 item 3 e §7):
 * nada de dados ou integrações falsas.
 */
export type CardsView = { el: HTMLElement; setContinue: (last: LastLaunched | null) => void };

function card(fid: string, action: string, icon: string, title: string, status: string): { el: HTMLElement; title: HTMLElement; status: HTMLElement } {
  const t = h('div', { class: 'card-title', text: title });
  const s = h('div', { class: 'card-status', text: status });
  const el = h('div', { class: 'card', role: 'button', 'data-focusable': true, 'data-fid': fid, 'data-action': action }, [
    h('div', { class: 'card-icon' }, [svgIcon(icon)]),
    h('div', { class: 'card-body' }, [t, s]),
  ]);
  return { el, title: t, status: s };
}

export function buildCards(): CardsView {
  const home = card('card:home', 'card-home', ICONS.home, 'Casa inteligente', 'Não configurada');
  const cont = card('card:continue', 'card-continue', ICONS.play, 'Continuar assistindo', 'Nenhum app aberto ainda');
  const cams = card('card:cameras', 'card-cameras', ICONS.camera, 'Câmeras', 'Câmeras não configuradas');
  const el = h('section', { class: 'cards' }, [home.el, cont.el, cams.el]);

  return {
    el,
    setContinue(last) {
      if (last) {
        setText(cont.title, 'Continuar: ' + last.name);
        setText(cont.status, 'Último app aberto pelo Jarvis');
      } else {
        setText(cont.title, 'Continuar assistindo');
        setText(cont.status, 'Nenhum app aberto ainda');
      }
    },
  };
}
