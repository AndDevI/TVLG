import { DEFAULT_DAY_START, DEFAULT_NIGHT_START, type ThemeName, type ThemePref } from '../core/time';

/**
 * Preferências locais (não secretas) com schema versionado.
 * Nunca guardar tokens/segredos aqui (plano §1.3 e §9).
 */
export type EffectsLevel = 'eco' | 'balanced' | 'full';

export type LastLaunched = { id: string; name: string; at: number };

export type Settings = {
  schema: 1;
  theme: ThemePref;
  dayStart: number;
  nightStart: number;
  /** ECO é o padrão: a TV-alvo foi relatada como lenta (plano §3.5). */
  effects: EffectsLevel;
  /** Ordem dos favoritos; vazio = usar a ordem padrão do catálogo. */
  favorites: string[];
  lastLaunched: LastLaunched | null;
  lastTheme: ThemeName;
  fpsMeter: boolean;
};

export const SETTINGS_KEY = 'jarvisos.settings';
export const MAX_FAVORITES = 16;
const APP_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function defaultSettings(): Settings {
  return {
    schema: 1,
    theme: 'auto',
    dayStart: DEFAULT_DAY_START,
    nightStart: DEFAULT_NIGHT_START,
    effects: 'eco',
    favorites: [],
    lastLaunched: null,
    lastTheme: 'day',
    fpsMeter: false,
  };
}

export function isValidAppId(id: unknown): id is string {
  return typeof id === 'string' && APP_ID_RE.test(id);
}

function oneOf<T extends string>(v: unknown, allowed: T[], fallback: T): T {
  return typeof v === 'string' && allowed.indexOf(v as T) !== -1 ? (v as T) : fallback;
}

function minutes(v: unknown, fallback: number): number {
  return typeof v === 'number' && v >= 0 && v < 24 * 60 && v % 1 === 0 ? v : fallback;
}

/**
 * Converte qualquer valor salvo (inclusive versões antigas ou lixo) num
 * Settings válido. Campo inválido volta ao padrão sem derrubar os demais.
 */
export function normalizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const r = migrate(raw as { [k: string]: unknown });

  const favs: string[] = [];
  if (Object.prototype.toString.call(r.favorites) === '[object Array]') {
    const list = r.favorites as unknown[];
    for (let i = 0; i < list.length && favs.length < MAX_FAVORITES; i++) {
      const id = list[i];
      if (isValidAppId(id) && favs.indexOf(id) === -1) favs.push(id);
    }
  }

  let last: LastLaunched | null = null;
  const ll = r.lastLaunched as { [k: string]: unknown } | null | undefined;
  if (ll && typeof ll === 'object' && isValidAppId(ll.id) && typeof ll.name === 'string' && typeof ll.at === 'number') {
    last = { id: ll.id, name: String(ll.name).slice(0, 80), at: ll.at };
  }

  let dayStart = minutes(r.dayStart, d.dayStart);
  let nightStart = minutes(r.nightStart, d.nightStart);
  if (dayStart >= nightStart) {
    dayStart = d.dayStart;
    nightStart = d.nightStart;
  }

  return {
    schema: 1,
    theme: oneOf<ThemePref>(r.theme, ['auto', 'light', 'dark'], d.theme),
    dayStart,
    nightStart,
    effects: oneOf<EffectsLevel>(r.effects, ['eco', 'balanced', 'full'], d.effects),
    favorites: favs,
    lastLaunched: last,
    lastTheme: oneOf<ThemeName>(r.lastTheme, ['day', 'night'], d.lastTheme),
    fpsMeter: r.fpsMeter === true,
  };
}

/** Migrações entre versões de schema. v0 = protótipo sem campo `schema`. */
function migrate(r: { [k: string]: unknown }): { [k: string]: unknown } {
  const out: { [k: string]: unknown } = {};
  for (const k in r) if (Object.prototype.hasOwnProperty.call(r, k)) out[k] = r[k];
  if (typeof out.schema !== 'number') {
    // v0 usava `mode` ('claro'|'escuro'|'automatico') e `perf` ('eco'|'full').
    if (out.theme === undefined && typeof out.mode === 'string') {
      out.theme = out.mode === 'claro' ? 'light' : out.mode === 'escuro' ? 'dark' : 'auto';
    }
    if (out.effects === undefined && typeof out.perf === 'string') out.effects = out.perf;
    out.schema = 1;
  }
  return out;
}

export class SettingsStore {
  private value: Settings;
  /** true quando o armazenamento falhou (cheio/bloqueado); preferências valem só nesta sessão. */
  volatile = false;

  constructor(private store: KeyValueStore | null, private onError?: (msg: string) => void) {
    this.value = this.load();
  }

  get(): Settings {
    return this.value;
  }

  update(patch: Partial<Settings>): Settings {
    const next = normalizeSettings(merge(this.value, patch));
    this.value = next;
    this.persist();
    return next;
  }

  reset(): Settings {
    this.value = defaultSettings();
    this.persist();
    return this.value;
  }

  private load(): Settings {
    if (!this.store) {
      this.volatile = true;
      return defaultSettings();
    }
    let raw: string | null = null;
    try {
      raw = this.store.getItem(SETTINGS_KEY);
    } catch (e) {
      this.volatile = true;
      this.report('Não foi possível ler as preferências salvas.');
      return defaultSettings();
    }
    if (!raw) return defaultSettings();
    try {
      return normalizeSettings(JSON.parse(raw));
    } catch (e) {
      this.report('Preferências salvas estavam corrompidas e foram redefinidas.');
      return defaultSettings();
    }
  }

  private persist(): void {
    if (!this.store) return;
    try {
      this.store.setItem(SETTINGS_KEY, JSON.stringify(this.value));
      this.volatile = false;
    } catch (e) {
      this.volatile = true;
      this.report('Não foi possível salvar as preferências (armazenamento indisponível).');
    }
  }

  private report(msg: string): void {
    if (this.onError) this.onError(msg);
  }
}

function merge(a: Settings, patch: Partial<Settings>): { [k: string]: unknown } {
  const out: { [k: string]: unknown } = {};
  for (const k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = (a as { [k: string]: unknown })[k];
  for (const k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) out[k] = (patch as { [k: string]: unknown })[k];
  return out;
}

export function safeLocalStorage(win: Window): KeyValueStore | null {
  try {
    const s = win.localStorage;
    const probe = '__jarvis_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch (e) {
    return null;
  }
}
