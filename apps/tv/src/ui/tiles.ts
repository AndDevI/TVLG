import { h, svgIcon } from '../core/dom';
import type { LauncherApp } from '../webos/types';
import { ICONS } from './icons';

export type TileOptions = {
  fid: string;
  action: string;
  favorite?: boolean;
  showFavorite?: boolean;
  moving?: boolean;
};

function letterArt(name: string): HTMLElement {
  const letter = (name.replace(/^\s+/, '').charAt(0) || '?').toUpperCase();
  return h('span', { class: 'tile-letter', text: letter });
}

/**
 * Tile de app. Ícone vem do webOS quando disponível; senão, inicial do nome
 * (plano §7.2: sem imagens remotas obrigatórias, fallback legível).
 */
export function buildAppTile(app: LauncherApp, opt: TileOptions): HTMLElement {
  const art = h('div', { class: 'tile-art' });
  if (app.iconUrl) {
    const img = document.createElement('img');
    img.className = 'tile-img';
    img.alt = '';
    img.onerror = function () {
      if (img.parentNode) img.parentNode.removeChild(img);
      art.appendChild(letterArt(app.name));
    };
    img.src = app.iconUrl;
    art.appendChild(img);
    if (app.iconColor) art.style.backgroundColor = app.iconColor;
  } else {
    art.appendChild(letterArt(app.name));
  }

  let cls = 'tile';
  if (opt.moving) cls += ' is-moving';
  if (!app.verified) cls += ' is-unverified';

  const tile = h(
    'div',
    {
      class: cls,
      role: 'button',
      'data-focusable': true,
      'data-fid': opt.fid,
      'data-action': opt.action,
      'data-app-id': app.id,
      'aria-label': app.name + (app.verified ? '' : ' (não verificado)'),
    },
    [art, h('div', { class: 'tile-name', text: app.name })],
  );
  if (!app.verified) tile.appendChild(h('div', { class: 'tile-note', text: 'não verificado' }));
  if (opt.showFavorite) {
    tile.appendChild(svgIcon(opt.favorite ? ICONS.starFilled : ICONS.star, 'tile-fav' + (opt.favorite ? ' is-on' : '')));
  }
  return tile;
}

export function buildAllAppsTile(): HTMLElement {
  return h(
    'div',
    { class: 'tile tile-all', role: 'button', 'data-focusable': true, 'data-fid': 'shelf:all', 'data-action': 'open-all-apps', 'aria-label': 'Todos os aplicativos' },
    [h('div', { class: 'tile-art' }, [svgIcon(ICONS.grid, 'tile-all-icon')]), h('div', { class: 'tile-name', text: 'Todos' })],
  );
}
