import { h, setText, svgIcon } from '../core/dom';
import type { NetState } from '../webos/network';
import { ICONS } from './icons';

export type HeaderView = {
  el: HTMLElement;
  setClock: (time: string, date: string) => void;
  setNet: (s: NetState) => void;
};

/** Cabeçalho: hora/data à esquerda, JARVIS OS no centro, rede/busca/config à direita (plano §3.1). */
export function buildHeader(): HeaderView {
  const time = h('div', { class: 'clock-time', text: '--:--' });
  const date = h('div', { class: 'clock-date', text: '' });
  const net = h('div', { class: 'net-status', title: 'Rede' });

  const el = h('header', { class: 'topbar' }, [
    h('div', { class: 'topbar-left' }, [time, date]),
    h('div', { class: 'topbar-center' }, [h('div', { class: 'brand', text: 'JARVIS OS' }), h('div', { class: 'brand-accent' })]),
    h('div', { class: 'topbar-right' }, [
      net,
      h('div', { class: 'icon-btn', role: 'button', 'data-focusable': true, 'data-fid': 'hdr:search', 'data-action': 'search', 'aria-label': 'Buscar aplicativo' }, [
        svgIcon(ICONS.search),
      ]),
      h('div', { class: 'icon-btn', role: 'button', 'data-focusable': true, 'data-fid': 'hdr:settings', 'data-action': 'open-prefs', 'aria-label': 'Preferências' }, [
        svgIcon(ICONS.settings),
      ]),
    ]),
  ]);

  let lastNet: NetState | null = null;
  return {
    el,
    setClock(t, d) {
      setText(time, t);
      setText(date, d);
    },
    setNet(s) {
      if (s === lastNet) return;
      lastNet = s;
      while (net.firstChild) net.removeChild(net.firstChild);
      const icon = s === 'offline' ? ICONS.wifiOff : s === 'wired' ? ICONS.wired : ICONS.wifi;
      net.appendChild(svgIcon(icon));
      net.className = 'net-status net-' + s;
      net.setAttribute(
        'aria-label',
        s === 'offline' ? 'Sem conexão' : s === 'wired' ? 'Conectado por cabo' : s === 'wifi' ? 'Wi-Fi conectado' : 'Rede: estado desconhecido',
      );
    },
  };
}
