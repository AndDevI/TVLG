import { clear, h, setText, svgIcon, toggleClass } from '../core/dom';
import type { DiscoveryResult, LauncherApp } from '../webos/types';
import { ICONS } from './icons';
import { Scroller } from './scroller';
import { buildAppTile } from './tiles';

export type AppsMode = 'open' | 'edit';

/** Tela "Todos os aplicativos": busca, abrir, e marcar/desmarcar favoritos. */
export class AllAppsScreen {
  readonly el: HTMLElement;
  readonly input: HTMLInputElement;
  private sub: HTMLElement;
  private notice: HTMLElement;
  private modeLabel: HTMLElement;
  private track: HTMLElement;
  private empty: HTMLElement;
  readonly scroller: Scroller;

  constructor() {
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'search-input';
    this.input.setAttribute('placeholder', 'Buscar aplicativo');
    this.input.setAttribute('autocomplete', 'off');
    this.input.setAttribute('spellcheck', 'false');
    this.input.setAttribute('aria-label', 'Buscar aplicativo');
    this.input.tabIndex = -1;

    this.sub = h('div', { class: 'screen-sub' });
    this.notice = h('div', { class: 'notice is-hidden', role: 'note' });
    this.modeLabel = h('span', { text: 'Editar favoritos' });
    this.track = h('div', { class: 'grid-track' });
    const viewport = h('div', { class: 'grid-viewport' }, [this.track]);
    this.empty = h('div', { class: 'empty is-hidden', text: 'Nenhum aplicativo encontrado.' });
    this.scroller = new Scroller(viewport, this.track, 'y');

    this.el = h('section', { class: 'screen screen-apps is-hidden', 'aria-label': 'Todos os aplicativos' }, [
      h('div', { class: 'screen-head' }, [
        h('div', { class: 'screen-back', 'aria-hidden': 'true' }, [svgIcon(ICONS.back), h('span', { text: 'Voltar' })]),
        h('h1', { class: 'screen-title', text: 'Todos os aplicativos' }),
        this.sub,
      ]),
      h('div', { class: 'controls' }, [
        h('div', { class: 'search-box', 'data-focusable': true, 'data-fid': 'apps:search', 'data-action': 'search-edit' }, [svgIcon(ICONS.search), this.input]),
        h('div', { class: 'chip', role: 'button', 'data-focusable': true, 'data-fid': 'apps:mode', 'data-action': 'toggle-apps-mode' }, [
          svgIcon(ICONS.edit),
          this.modeLabel,
        ]),
        h('div', { class: 'chip', role: 'button', 'data-focusable': true, 'data-fid': 'apps:refresh', 'data-action': 'refresh-apps' }, [
          svgIcon(ICONS.refresh),
          h('span', { text: 'Atualizar lista' }),
        ]),
      ]),
      this.notice,
      viewport,
      this.empty,
    ]);
  }

  render(apps: LauncherApp[], favoriteIds: string[], mode: AppsMode, discovery: DiscoveryResult | null): void {
    clear(this.track);
    for (const app of apps) {
      const fav = favoriteIds.indexOf(app.id) !== -1;
      this.track.appendChild(
        buildAppTile(app, { fid: 'grid:' + app.id, action: mode === 'edit' ? 'toggle-favorite' : 'launch', favorite: fav, showFavorite: mode === 'edit' || fav }),
      );
    }
    toggleClass(this.empty, 'is-hidden', apps.length > 0);
    setText(this.modeLabel, mode === 'edit' ? 'Concluir edição' : 'Editar favoritos');
    toggleClass(this.el, 'is-editing', mode === 'edit');

    const total = discovery ? discovery.apps.length : 0;
    let sub = total + (total === 1 ? ' aplicativo' : ' aplicativos');
    if (mode === 'edit') sub += ' · OK marca ou desmarca a estrela dos favoritos';
    setText(this.sub, sub);

    let notice = '';
    if (discovery && discovery.method === 'unverified') {
      notice = 'Não foi possível confirmar quais apps estão instalados nesta TV. Itens “não verificados” podem não abrir.';
    } else if (discovery && discovery.method === 'mock') {
      notice = 'Dados simulados: fora da TV LG, a lista e a abertura de apps são apenas demonstração.';
    }
    setText(this.notice, notice);
    toggleClass(this.notice, 'is-hidden', !notice);
  }
}
