import { clear, h, setText } from '../core/dom';
import { formatMinutes } from '../core/time';
import type { DiagEntry } from '../services/diagnostics';
import type { Settings } from '../services/settings';

export type PrefsInfo = {
  version: string;
  build: string;
  platform: string;
  viewport: string;
  luna: string;
  discovery: string;
  interactiveMs: number | null;
  storage: string;
  assistant: string;
  lastError: string;
  recent: DiagEntry[];
};

const THEME_LABEL = { auto: 'Automático (por horário)', light: 'Claro', dark: 'Escuro' };
const FX_LABEL = { eco: 'Econômico', balanced: 'Equilibrado', full: 'Completo' };

type Row = { fid: string; label: string; action: string; adjust?: string; hint?: string };

const ROWS: Row[] = [
  { fid: 'pref:theme', label: 'Tema', action: 'adjust', adjust: 'theme' },
  { fid: 'pref:dayStart', label: 'Início do dia', action: 'adjust', adjust: 'dayStart' },
  { fid: 'pref:nightStart', label: 'Início da noite', action: 'adjust', adjust: 'nightStart' },
  { fid: 'pref:effects', label: 'Efeitos visuais', action: 'adjust', adjust: 'effects' },
  { fid: 'pref:organize', label: 'Organizar aplicativos da tela inicial', action: 'organize', hint: 'OK' },
  { fid: 'pref:lgsettings', label: 'Abrir configurações da TV LG', action: 'open-lg-settings', hint: 'OK' },
  { fid: 'pref:fps', label: 'Medidor de FPS (diagnóstico)', action: 'adjust', adjust: 'fpsMeter' },
  { fid: 'pref:reset', label: 'Restaurar padrões do Jarvis OS', action: 'reset', hint: 'OK' },
];

export class PreferencesScreen {
  readonly el: HTMLElement;
  private values: { [fid: string]: HTMLElement } = {};
  private info: HTMLElement;
  private log: HTMLElement;
  private resetArmed = false;

  constructor() {
    const list = h('div', { class: 'prefs-list' });
    for (const row of ROWS) {
      const value = h('span', { class: 'pref-value', text: row.hint || '' });
      this.values[row.fid] = value;
      const attrs: { [k: string]: string | boolean } = { class: 'pref-row', role: 'button', 'data-focusable': true, 'data-fid': row.fid, 'data-action': row.action };
      if (row.adjust) attrs['data-adjust'] = row.adjust;
      list.appendChild(
        h('div', attrs, [
          h('span', { class: 'pref-label', text: row.label }),
          h('span', { class: 'pref-control' }, [
            h('span', { class: row.adjust ? 'pref-arrow' : 'pref-arrow is-blank', text: '‹' }),
            value,
            h('span', { class: row.adjust ? 'pref-arrow' : 'pref-arrow is-blank', text: '›' }),
          ]),
        ]),
      );
    }
    this.info = h('dl', { class: 'info-list' });
    this.log = h('ol', { class: 'diag-list' });

    this.el = h('section', { class: 'screen screen-prefs is-hidden', 'aria-label': 'Preferências' }, [
      h('div', { class: 'screen-head' }, [
        h('h1', { class: 'screen-title', text: 'Preferências' }),
        h('div', { class: 'screen-sub', text: '←/→ altera o valor · Voltar retorna à tela inicial' }),
      ]),
      h('div', { class: 'prefs-body' }, [
        list,
        h('aside', { class: 'prefs-info' }, [h('h2', { class: 'info-title', text: 'Sobre e diagnóstico' }), this.info, h('h3', { class: 'info-subtitle', text: 'Eventos recentes' }), this.log]),
      ]),
    ]);
  }

  render(s: Settings, info: PrefsInfo): void {
    setText(this.values['pref:theme'], THEME_LABEL[s.theme]);
    setText(this.values['pref:dayStart'], formatMinutes(s.dayStart));
    setText(this.values['pref:nightStart'], formatMinutes(s.nightStart));
    setText(this.values['pref:effects'], FX_LABEL[s.effects]);
    setText(this.values['pref:fps'], s.fpsMeter ? 'Ligado' : 'Desligado');
    setText(this.values['pref:reset'], this.resetArmed ? 'Pressione OK de novo para confirmar' : 'OK');

    clear(this.info);
    const pairs: Array<[string, string]> = [
      ['Versão', info.version + ' (build ' + info.build + ')'],
      ['Plataforma', info.platform],
      ['Resolução', info.viewport],
      ['Serviços webOS', info.luna],
      ['Descoberta de apps', info.discovery],
      ['Tempo até interativo', info.interactiveMs === null ? 'medindo…' : info.interactiveMs + ' ms'],
      ['Preferências', info.storage],
      ['Assistente Jarvis', info.assistant],
      ['Último erro', info.lastError],
    ];
    for (const [k, v] of pairs) {
      this.info.appendChild(h('dt', { text: k }));
      this.info.appendChild(h('dd', { text: v }));
    }

    clear(this.log);
    const recent = info.recent.slice(-6).reverse();
    if (!recent.length) this.log.appendChild(h('li', { class: 'diag-empty', text: 'Nenhum evento registrado.' }));
    for (const e of recent) {
      const d = new Date(e.t);
      const hhmm = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
      this.log.appendChild(h('li', { class: 'diag-' + e.kind, text: hhmm + ' · ' + e.msg }));
    }
  }

  /** Reset exige dois OKs seguidos; retorna true quando confirmado. */
  armReset(): boolean {
    if (this.resetArmed) {
      this.resetArmed = false;
      return true;
    }
    this.resetArmed = true;
    return false;
  }

  /** Retorna true se havia um reset armado (a tela precisa ser redesenhada). */
  disarmReset(): boolean {
    const was = this.resetArmed;
    this.resetArmed = false;
    return was;
  }
}
