import type { AssistantProvider } from './assistant/provider';
import { clear, closestWithAttr, h, hasClass, setText, toggleClass } from './core/dom';
import { FocusManager } from './core/focus';
import { navKey, type NavKey } from './core/keys';
import { formatDate, formatTime, greeting, isClockPlausible, msUntilNextMinute, resolveTheme, type ThemeName } from './core/time';
import type { Diagnostics } from './services/diagnostics';
import { effectiveFavoriteIds, filterApps, moveFavorite, resolveShelf, toggleFavorite } from './services/favorites';
import { FpsMeter, IdleTracker, measureInteractive, type IdleState } from './services/performance';
import { MAX_FAVORITES, type EffectsLevel, type Settings, type SettingsStore } from './services/settings';
import { AllAppsScreen, type AppsMode } from './ui/allApps';
import { buildCards, type CardsView } from './ui/cards';
import { buildHeader, type HeaderView } from './ui/header';
import { buildOrb, type OrbView } from './ui/orb';
import { PreferencesScreen } from './ui/preferences';
import { Scroller } from './ui/scroller';
import { buildAllAppsTile, buildAppTile } from './ui/tiles';
import { buildToast, type ToastView } from './ui/toast';
import type { LunaBridge } from './webos/bridge';
import type { Capabilities } from './webos/capabilities';
import { installLifecycle } from './webos/lifecycle';
import { readNetworkState } from './webos/network';
import type { DiscoveryResult, LauncherApp, TvAppManager } from './webos/types';

type Screen = 'home' | 'apps' | 'prefs';

export type AppDeps = {
  win: Window;
  manager: TvAppManager;
  bridge: LunaBridge;
  settings: SettingsStore;
  diag: Diagnostics;
  caps: Capabilities;
  assistant: AssistantProvider;
  now?: () => Date;
};

const IDLE_PAUSE_MS: { [k in EffectsLevel]: number } = { eco: 60 * 1000, balanced: 3 * 60 * 1000, full: 5 * 60 * 1000 };
const IDLE_DIM_MS = 10 * 60 * 1000;
const REDISCOVER_AFTER_MS = 5 * 60 * 1000;
const THEME_STEP_MIN = 30;

export class JarvisApp {
  private doc: Document;
  private html: HTMLElement;
  private root!: HTMLElement;
  private header!: HeaderView;
  private orb!: OrbView;
  private cards!: CardsView;
  private toast!: ToastView;
  private homeEl!: HTMLElement;
  private greetHello!: HTMLElement;
  private shelfTrack!: HTMLElement;
  private shelfScroller!: Scroller;
  private shelfHint!: HTMLElement;
  private allApps!: AllAppsScreen;
  private prefs!: PreferencesScreen;
  private fpsEl!: HTMLElement;
  private dimEl!: HTMLElement;
  private focus!: FocusManager;

  private screen: Screen = 'home';
  private discovery: DiscoveryResult | null = null;
  private launching = false;
  private reorder: { picked: string | null } | null = null;
  private appsMode: AppsMode = 'open';
  private query = '';
  private interactiveMs: number | null = null;
  private clockTimer: number | null = null;
  private idle: IdleTracker;
  private idleState: IdleState = 'active';
  private fps: FpsMeter;
  private hidden = false;
  private userMoved = false;
  private theme: ThemeName = 'day';

  constructor(private d: AppDeps) {
    this.doc = d.win.document;
    this.html = this.doc.documentElement;
    const self = this;
    this.idle = new IdleTracker(IDLE_PAUSE_MS[d.settings.get().effects], IDLE_DIM_MS, function (s) {
      self.onIdle(s);
    });
    this.fps = new FpsMeter(function (v) {
      setText(self.fpsEl, v + ' fps');
    });
  }

  private now(): Date {
    return this.d.now ? this.d.now() : new Date();
  }

  // ---------------------------------------------------------------- montagem

  start(root: HTMLElement): void {
    this.root = root;
    this.mount();
    this.applySettings();
    this.tickClock();
    this.renderShelf();
    this.focus.restore('card:continue');
    this.bindInput();
    this.bindLifecycle();
    this.idle.activity();
    this.loadApps(false);
    this.refreshNet();
    const self = this;
    measureInteractive(function (ms) {
      self.interactiveMs = ms;
      self.d.diag.log('info', 'Home interativa em ' + ms + ' ms');
    });
  }

  private mount(): void {
    const self = this;
    this.header = buildHeader();
    this.orb = buildOrb();
    this.cards = buildCards();
    this.toast = buildToast();
    this.allApps = new AllAppsScreen();
    this.prefs = new PreferencesScreen();

    this.greetHello = h('div', { class: 'greeting-hello', text: '' });
    this.shelfTrack = h('div', { class: 'shelf-track' });
    const shelfViewport = h('div', { class: 'shelf-viewport' }, [this.shelfTrack]);
    this.shelfScroller = new Scroller(shelfViewport, this.shelfTrack, 'x');
    this.shelfHint = h('div', { class: 'section-hint' });

    this.homeEl = h('main', { class: 'screen screen-home' }, [
      h('section', { class: 'hero' }, [
        h('div', { class: 'greeting' }, [this.greetHello, h('div', { class: 'greeting-sub', text: 'Sua casa, em harmonia.' })]),
        h('div', { class: 'orb-slot' }, [this.orb.el]),
      ]),
      this.cards.el,
      h('section', { class: 'apps' }, [
        h('div', { class: 'section-head' }, [h('h2', { class: 'section-title', text: 'Seus aplicativos' }), this.shelfHint]),
        shelfViewport,
      ]),
    ]);

    this.fpsEl = h('div', { class: 'fps-meter is-hidden', 'aria-hidden': 'true', text: '-- fps' });
    this.dimEl = h('div', { class: 'dim-overlay', 'aria-hidden': 'true' });
    const badge =
      this.d.manager.kind === 'mock' ? h('div', { class: 'mock-badge', text: 'Dados simulados · fora da TV' }) : null;

    clear(this.root);
    this.root.appendChild(this.header.el);
    this.root.appendChild(this.homeEl);
    this.root.appendChild(this.allApps.el);
    this.root.appendChild(this.prefs.el);
    this.root.appendChild(this.toast.el);
    if (badge) this.root.appendChild(badge);
    this.root.appendChild(this.fpsEl);
    this.root.appendChild(this.dimEl);

    this.cards.setContinue(this.d.settings.get().lastLaunched);

    this.focus = new FocusManager(this.root, {
      onFocus(el) {
        self.onFocusChanged(el);
      },
    });
  }

  // ------------------------------------------------------------ preferências

  private applySettings(): void {
    const s = this.d.settings.get();
    this.setFx(s.effects);
    this.applyTheme(s);
    this.idle.setPauseAfter(IDLE_PAUSE_MS[s.effects]);
    toggleClass(this.fpsEl, 'is-hidden', !s.fpsMeter);
    if (s.fpsMeter && !this.hidden) this.fps.start();
    else this.fps.stop();
    this.cards.setContinue(s.lastLaunched);
  }

  private setFx(level: EffectsLevel): void {
    toggleClass(this.html, 'fx-eco', level === 'eco');
    toggleClass(this.html, 'fx-balanced', level === 'balanced');
    toggleClass(this.html, 'fx-full', level === 'full');
  }

  private applyTheme(s: Settings): void {
    const now = this.now();
    const next = resolveTheme(s.theme, now, s.dayStart, s.nightStart, s.lastTheme);
    if (next !== this.theme || !hasClass(this.html, 'theme-' + next)) {
      this.theme = next;
      toggleClass(this.html, 'theme-day', next === 'day');
      toggleClass(this.html, 'theme-night', next === 'night');
    }
    // Guarda o último tema calculado com relógio válido (fallback de relógio inválido).
    if (s.theme === 'auto' && isClockPlausible(now) && s.lastTheme !== next) {
      this.d.settings.update({ lastTheme: next });
    }
  }

  private adjust(name: string | null, dir: -1 | 1): void {
    const s = this.d.settings.get();
    const cycle = function <T>(list: T[], cur: T): T {
      const i = list.indexOf(cur);
      return list[(i + dir + list.length) % list.length];
    };
    if (name === 'theme') this.d.settings.update({ theme: cycle(['auto', 'light', 'dark'] as Settings['theme'][], s.theme) });
    else if (name === 'effects') this.d.settings.update({ effects: cycle(['eco', 'balanced', 'full'] as EffectsLevel[], s.effects) });
    else if (name === 'fpsMeter') this.d.settings.update({ fpsMeter: !s.fpsMeter });
    else if (name === 'dayStart') {
      const v = s.dayStart + dir * THEME_STEP_MIN;
      if (v >= 0 && v < s.nightStart) this.d.settings.update({ dayStart: v });
    } else if (name === 'nightStart') {
      const v = s.nightStart + dir * THEME_STEP_MIN;
      if (v > s.dayStart && v < 24 * 60) this.d.settings.update({ nightStart: v });
    }
    this.applySettings();
    this.renderPrefs();
  }

  // ------------------------------------------------------------------ relógio

  private tickClock(): void {
    if (this.clockTimer !== null) clearTimeout(this.clockTimer);
    this.clockTimer = null;
    const now = this.now();
    if (isClockPlausible(now)) {
      this.header.setClock(formatTime(now), formatDate(now));
      setText(this.greetHello, greeting(now));
    } else {
      this.header.setClock('--:--', 'Relógio não sincronizado');
      setText(this.greetHello, 'Olá.');
    }
    this.applyTheme(this.d.settings.get());
    if (this.hidden) return;
    const self = this;
    this.clockTimer = this.d.win.setTimeout(function () {
      self.tickClock();
    }, msUntilNextMinute(now));
  }

  // --------------------------------------------------------------------- apps

  private apps(): LauncherApp[] {
    return this.discovery ? this.discovery.apps : [];
  }

  private findApp(id: string): LauncherApp | null {
    for (const a of this.apps()) if (a.id === id) return a;
    return null;
  }

  private loadApps(manual: boolean): void {
    const self = this;
    this.d.manager.listAvailableApps().then(
      function (res) {
        self.discovery = res;
        self.d.diag.log('discovery', res.method + ' · ' + res.notes.join(' | '));
        self.renderShelf();
        self.renderAllApps();
        if (!self.userMoved && self.screen === 'home') {
          const first = self.shelfTrack.querySelector('[data-action="launch"]') as HTMLElement | null;
          if (first) self.focus.focus(first);
        }
        if (manual) self.toast.show('Lista atualizada: ' + res.apps.length + ' aplicativos.');
      },
      function (err: unknown) {
        self.d.diag.log('error', 'Falha ao listar apps: ' + String(err));
        self.toast.show('Não foi possível carregar a lista de aplicativos.', 'error', 6000);
      },
    );
  }

  private renderShelf(): void {
    clear(this.shelfTrack);
    if (!this.discovery) {
      this.shelfTrack.appendChild(h('div', { class: 'shelf-loading', text: 'Carregando aplicativos…' }));
    } else {
      const shelf = resolveShelf(this.apps(), this.d.settings.get().favorites);
      const picked = this.reorder ? this.reorder.picked : null;
      for (const app of shelf) {
        this.shelfTrack.appendChild(buildAppTile(app, { fid: 'shelf:' + app.id, action: 'launch', moving: picked === app.id }));
      }
      if (!shelf.length) {
        this.shelfTrack.appendChild(h('div', { class: 'shelf-loading', text: 'Nenhum aplicativo confirmado. Abra “Todos”.' }));
      }
    }
    if (!this.reorder) this.shelfTrack.appendChild(buildAllAppsTile());
    setText(
      this.shelfHint,
      this.reorder
        ? this.reorder.picked
          ? 'Movendo: ←/→ para mudar a posição · OK para soltar'
          : 'Organizar: OK para pegar um app · Voltar para concluir'
        : '',
    );
    toggleClass(this.homeEl, 'is-reordering', !!this.reorder);
    if (this.screen === 'home') this.focus.revalidate();
  }

  private renderAllApps(): void {
    const apps = this.apps();
    const favs = effectiveFavoriteIds(apps, this.d.settings.get().favorites);
    this.allApps.render(filterApps(apps, this.query), favs, this.appsMode, this.discovery);
    if (this.screen === 'apps') this.focus.revalidate();
  }

  private renderPrefs(): void {
    const s = this.d.settings.get();
    const caps = this.d.caps;
    const last = this.d.diag.lastError();
    const disc = this.discovery;
    this.prefs.render(s, {
      version: __APP_VERSION__,
      build: __BUILD_ID__,
      platform: caps.isWebOS ? caps.webOSVersionHint + ' · Chromium ' + (caps.chromium || '?') : 'Navegador (fora da TV)',
      viewport: caps.viewport,
      luna: this.d.bridge.available ? 'disponíveis via ' + this.d.bridge.via : 'indisponíveis',
      discovery: disc ? disc.method + ' (' + disc.apps.length + ' apps)' : 'carregando…',
      interactiveMs: this.interactiveMs,
      storage: this.d.settings.volatile ? 'não persistem (armazenamento indisponível)' : 'salvas nesta TV',
      assistant: this.d.assistant.enabled ? 'ativo' : 'desativado nesta versão',
      lastError: last ? last.msg : 'nenhum',
      recent: this.d.diag.list(),
    });
  }

  private launch(app: { id: string; name: string; launchParams?: { [k: string]: unknown } }): void {
    if (this.launching) return;
    this.launching = true;
    this.orb.set('launching');
    this.toast.show('Abrindo ' + app.name + '…', 'info', 9000);
    const self = this;
    this.d.manager.launch(app).then(function (res) {
      self.launching = false;
      if (res.ok) {
        const s = self.d.settings.update({ lastLaunched: { id: app.id, name: app.name, at: new Date().getTime() } });
        self.cards.setContinue(s.lastLaunched);
        self.d.diag.log('launch', 'Abriu ' + app.id);
        if (self.d.manager.kind === 'mock') self.toast.show('Simulação: ' + app.name + ' seria aberto agora.');
      } else {
        self.orb.set('error');
        self.toast.show(res.reason, 'error', 7000);
        self.d.diag.log('launch-error', app.id + ' → ' + (res.code !== undefined ? res.code : res.category));
      }
    });
  }

  // -------------------------------------------------------------------- telas

  private showScreen(next: Screen): void {
    if (next === this.screen) return;
    this.focus.rememberCurrent();
    this.screen = next;
    toggleClass(this.homeEl, 'is-hidden', next !== 'home');
    toggleClass(this.header.el, 'is-hidden', next !== 'home');
    toggleClass(this.allApps.el, 'is-hidden', next !== 'apps');
    toggleClass(this.prefs.el, 'is-hidden', next !== 'prefs');
    // Fora da Home o orbe fica oculto e suas animações param.
    toggleClass(this.html, 'orb-offscreen', next !== 'home');
    if (next === 'home') this.focus.setScope('home', this.root);
    else if (next === 'apps') {
      this.renderAllApps();
      this.focus.setScope('apps', this.allApps.el);
    } else {
      this.prefs.disarmReset();
      this.renderPrefs();
      this.focus.setScope('prefs', this.prefs.el);
    }
    this.focus.restore();
  }

  private startReorder(): void {
    if (!this.discovery || !this.apps().length) {
      this.toast.show('Aguarde a lista de aplicativos carregar.');
      return;
    }
    this.reorder = { picked: null };
    this.showScreen('home');
    this.renderShelf();
    const first = this.shelfTrack.querySelector('[data-action="launch"]') as HTMLElement | null;
    if (first) this.focus.focus(first);
  }

  private finishReorder(): void {
    this.reorder = null;
    this.renderShelf();
    this.toast.show('Ordem dos aplicativos salva.');
  }

  private movePicked(dir: -1 | 1): void {
    if (!this.reorder || !this.reorder.picked) return;
    const id = this.reorder.picked;
    const apps = this.apps();
    const ids = effectiveFavoriteIds(apps, this.d.settings.get().favorites);
    const visible: string[] = [];
    for (const a of resolveShelf(apps, ids)) visible.push(a.id);
    const next = moveFavorite(ids, visible, id, dir);
    if (next === ids) return;
    this.d.settings.update({ favorites: next });
    this.renderShelf();
    this.focus.restore('shelf:' + id);
  }

  // ----------------------------------------------------------------- entrada

  private bindInput(): void {
    const self = this;
    this.doc.addEventListener(
      'keydown',
      function (e: KeyboardEvent) {
        self.onKey(e);
      },
      false,
    );
    // Magic Remote: ponteiro foca ao passar e ativa ao clicar.
    this.root.addEventListener(
      'mouseover',
      function (e: MouseEvent) {
        const el = closestWithAttr(e.target as Element, 'data-focusable', self.root);
        if (el && self.inScope(el)) {
          self.userMoved = true;
          self.focus.focus(el);
        }
      },
      false,
    );
    this.root.addEventListener(
      'click',
      function (e: MouseEvent) {
        const el = closestWithAttr(e.target as Element, 'data-focusable', self.root);
        if (el && self.inScope(el)) {
          self.focus.focus(el);
          self.activate(el);
        }
      },
      false,
    );
    this.root.addEventListener(
      'mousemove',
      function () {
        self.wake();
      },
      false,
    );
    const input = this.allApps.input;
    input.addEventListener(
      'input',
      function () {
        self.query = input.value.slice(0, 40);
        self.renderAllApps();
        self.allApps.scroller.reset();
      },
      false,
    );
    input.addEventListener(
      'blur',
      function () {
        const box = input.parentElement;
        if (box) toggleClass(box, 'is-editing', false);
      },
      false,
    );
  }

  private inScope(el: HTMLElement): boolean {
    if (this.screen === 'home') return !this.allApps.el.contains(el) && !this.prefs.el.contains(el);
    if (this.screen === 'apps') return this.allApps.el.contains(el);
    return this.prefs.el.contains(el);
  }

  /** Retorna true se a tecla serviu só para acordar a tela escurecida. */
  private wake(): boolean {
    const wasDimmed = this.idleState === 'dimmed';
    this.idle.activity();
    return wasDimmed;
  }

  private onKey(e: KeyboardEvent): void {
    const input = this.allApps.input;
    const inText = this.doc.activeElement === input;
    const k = navKey(e, inText);
    if (this.wake()) {
      e.preventDefault();
      return;
    }
    if (!k) return;

    if (inText) {
      if (k === 'left' || k === 'right') return; // cursor dentro do texto
      e.preventDefault();
      input.blur();
      if (k === 'up' || k === 'down') this.focus.move(k);
      return;
    }

    e.preventDefault();
    if (k === 'back') {
      this.back();
      return;
    }
    if (k === 'ok') {
      if (this.focus.focused) this.activate(this.focus.focused);
      return;
    }
    this.arrow(k);
  }

  private arrow(k: NavKey): void {
    this.userMoved = true;
    const f = this.focus.focused;
    if (this.reorder && this.reorder.picked) {
      if (k === 'left' || k === 'right') this.movePicked(k === 'left' ? -1 : 1);
      return;
    }
    if (f && f.hasAttribute('data-adjust') && (k === 'left' || k === 'right')) {
      this.adjust(f.getAttribute('data-adjust'), k === 'left' ? -1 : 1);
      return;
    }
    if (k === 'up' || k === 'down' || k === 'left' || k === 'right') this.focus.move(k);
  }

  private back(): void {
    if (this.reorder) {
      if (this.reorder.picked) {
        this.reorder.picked = null;
        this.renderShelf();
      } else {
        this.finishReorder();
      }
      return;
    }
    if (this.screen !== 'home') {
      this.showScreen('home');
      return;
    }
    // Na Home, Voltar não sai do launcher (evita laço com a Home da LG).
  }

  private activate(el: HTMLElement): void {
    const action = el.getAttribute('data-action');
    const appId = el.getAttribute('data-app-id');
    if (action !== 'reset') this.prefs.disarmReset();

    switch (action) {
      case 'launch': {
        if (!appId) return;
        if (this.reorder) {
          this.reorder.picked = this.reorder.picked === appId ? null : appId;
          this.renderShelf();
          this.focus.restore('shelf:' + appId);
          return;
        }
        const app = this.findApp(appId);
        if (app) this.launch(app);
        return;
      }
      case 'toggle-favorite': {
        if (!appId) return;
        const apps = this.apps();
        const ids = effectiveFavoriteIds(apps, this.d.settings.get().favorites);
        if (ids.indexOf(appId) === -1 && ids.length >= MAX_FAVORITES) {
          this.toast.show('Limite de ' + MAX_FAVORITES + ' favoritos atingido.');
          return;
        }
        this.d.settings.update({ favorites: toggleFavorite(ids, appId) });
        this.renderAllApps();
        this.renderShelf();
        this.focus.restore('grid:' + appId);
        return;
      }
      case 'open-all-apps':
        this.showScreen('apps');
        return;
      case 'search':
        this.showScreen('apps');
        this.focus.restore('apps:search');
        this.startTextEdit();
        return;
      case 'search-edit':
        this.startTextEdit();
        return;
      case 'open-prefs':
        this.showScreen('prefs');
        return;
      case 'toggle-apps-mode':
        this.appsMode = this.appsMode === 'open' ? 'edit' : 'open';
        this.renderAllApps();
        return;
      case 'refresh-apps':
        this.loadApps(true);
        return;
      case 'card-home':
        this.toast.show('Casa inteligente ainda não está configurada. A integração faz parte de uma versão futura.');
        return;
      case 'card-cameras':
        this.toast.show('Nenhuma câmera configurada. A integração faz parte de uma versão futura.');
        return;
      case 'card-continue': {
        const last = this.d.settings.get().lastLaunched;
        if (last) {
          this.launch(this.findApp(last.id) || { id: last.id, name: last.name });
        } else {
          const first = this.shelfTrack.querySelector('[data-action="launch"]') as HTMLElement | null;
          if (first) this.focus.focus(first);
          this.toast.show('Escolha um aplicativo na fileira abaixo.');
        }
        return;
      }
      case 'adjust':
        this.adjust(el.getAttribute('data-adjust'), 1);
        return;
      case 'organize':
        this.startReorder();
        return;
      case 'open-lg-settings': {
        let target: LauncherApp | null = null;
        for (const a of this.apps()) if (a.catalogKey === 'settings' && a.verified) target = a;
        if (target) this.launch(target);
        else this.toast.show('Use o botão de configurações do controle para abrir as configurações da LG.', 'info', 6000);
        return;
      }
      case 'reset':
        if (this.prefs.armReset()) {
          this.d.settings.reset();
          this.applySettings();
          this.renderShelf();
          this.toast.show('Preferências do Jarvis OS restauradas.');
        }
        this.renderPrefs();
        return;
      default:
        return;
    }
  }

  private startTextEdit(): void {
    const input = this.allApps.input;
    const box = input.parentElement;
    if (box) toggleClass(box, 'is-editing', true);
    try {
      input.focus();
    } catch (e) {
      /* sem foco nativo disponível */
    }
  }

  private onFocusChanged(el: HTMLElement): void {
    if (this.shelfTrack.contains(el)) this.shelfScroller.ensureVisible(el);
    else if (this.allApps.el.contains(el)) this.allApps.scroller.ensureVisible(el);
    const onCards = this.cards.el.contains(el);
    if (!this.launching) this.orb.set(onCards ? 'focus' : 'idle');
    if (this.screen === 'prefs' && el.getAttribute('data-fid') !== 'pref:reset' && this.prefs.disarmReset()) {
      this.renderPrefs();
    }
  }

  // ---------------------------------------------------- ciclo de vida/ociosidade

  private bindLifecycle(): void {
    const self = this;
    installLifecycle(this.doc, {
      onHidden() {
        self.hidden = true;
        toggleClass(self.html, 'anim-paused', true);
        if (self.clockTimer !== null) clearTimeout(self.clockTimer);
        self.clockTimer = null;
        self.idle.stop();
        self.fps.stop();
      },
      onVisible(ms) {
        self.hidden = false;
        self.launching = false;
        self.toast.hide();
        self.tickClock();
        self.idle.activity();
        self.applySettings();
        self.refreshNet();
        if (ms > REDISCOVER_AFTER_MS) self.loadApps(false);
        self.focus.revalidate();
      },
      onRelaunch() {
        if (self.reorder) self.finishReorder();
        self.showScreen('home');
      },
    });
  }

  private onIdle(s: IdleState): void {
    this.idleState = s;
    toggleClass(this.html, 'anim-paused', s !== 'active' || this.hidden);
    toggleClass(this.dimEl, 'is-visible', s === 'dimmed');
  }

  private refreshNet(): void {
    const self = this;
    readNetworkState(this.d.bridge, this.d.win.navigator).then(function (s) {
      self.header.setNet(s);
    });
  }
}
