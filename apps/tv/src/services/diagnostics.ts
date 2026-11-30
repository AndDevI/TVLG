import type { KeyValueStore } from './settings';

/**
 * Registro local de eventos técnicos (sem telemetria externa — plano §9).
 * Guarda timestamp, tipo e mensagem curta; nada de navegação do usuário.
 */
export type DiagKind = 'info' | 'launch' | 'launch-error' | 'discovery' | 'error';
export type DiagEntry = { t: number; kind: DiagKind; msg: string };

export const DIAG_KEY = 'jarvisos.diag';
const MAX_ENTRIES = 40;

export class Diagnostics {
  private entries: DiagEntry[] = [];
  private listeners: Array<() => void> = [];

  constructor(private store: KeyValueStore | null, private now: () => number = () => new Date().getTime()) {
    this.entries = this.load();
  }

  log(kind: DiagKind, msg: string): void {
    this.entries.push({ t: this.now(), kind, msg: String(msg).slice(0, 200) });
    if (this.entries.length > MAX_ENTRIES) this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    this.persist();
    for (const fn of this.listeners) fn();
  }

  list(): DiagEntry[] {
    return this.entries.slice();
  }

  lastError(): DiagEntry | null {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i];
      if (e.kind === 'error' || e.kind === 'launch-error') return e;
    }
    return null;
  }

  onChange(fn: () => void): void {
    this.listeners.push(fn);
  }

  /** Captura erros não tratados para o painel de diagnóstico. */
  installGlobalHandler(win: Window): void {
    const self = this;
    win.onerror = function (message, source, line) {
      const where = source ? String(source).split('/').pop() + ':' + line : '';
      self.log('error', String(message) + (where ? ' @ ' + where : ''));
      return false;
    };
  }

  private load(): DiagEntry[] {
    if (!this.store) return [];
    try {
      const raw = this.store.getItem(DIAG_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (Object.prototype.toString.call(parsed) !== '[object Array]') return [];
      const out: DiagEntry[] = [];
      for (const e of parsed as Array<{ [k: string]: unknown }>) {
        if (e && typeof e.t === 'number' && typeof e.kind === 'string' && typeof e.msg === 'string') {
          out.push({ t: e.t, kind: e.kind as DiagKind, msg: e.msg });
        }
      }
      return out.slice(-MAX_ENTRIES);
    } catch (e) {
      return [];
    }
  }

  private persist(): void {
    if (!this.store) return;
    try {
      this.store.setItem(DIAG_KEY, JSON.stringify(this.entries));
    } catch (e) {
      /* armazenamento cheio: mantém só em memória */
    }
  }
}
