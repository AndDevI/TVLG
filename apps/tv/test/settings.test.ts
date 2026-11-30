import { describe, expect, it } from 'vitest';
import { defaultSettings, normalizeSettings, SETTINGS_KEY, SettingsStore, type KeyValueStore } from '../src/services/settings';

class MemoryStore implements KeyValueStore {
  data: { [k: string]: string } = {};
  failWrites = false;
  getItem(k: string) {
    return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error('QuotaExceededError');
    this.data[k] = v;
  }
  removeItem(k: string) {
    delete this.data[k];
  }
}

describe('normalizeSettings', () => {
  it('padrão: tema automático e efeitos ECO (TV lenta)', () => {
    const d = defaultSettings();
    expect(d.theme).toBe('auto');
    expect(d.effects).toBe('eco');
    expect(d.favorites).toEqual([]);
  });

  it('descarta campos inválidos sem perder os válidos', () => {
    const s = normalizeSettings({ schema: 1, theme: 'roxo', effects: 'full', dayStart: 'x', favorites: ['netflix', 'bad id!', 'netflix', 42] });
    expect(s.theme).toBe('auto');
    expect(s.effects).toBe('full');
    expect(s.dayStart).toBe(360);
    expect(s.favorites).toEqual(['netflix']);
  });

  it('migra o protótipo v0 (sem schema)', () => {
    const s = normalizeSettings({ mode: 'escuro', perf: 'balanced' });
    expect(s.schema).toBe(1);
    expect(s.theme).toBe('dark');
    expect(s.effects).toBe('balanced');
  });

  it('rejeita dia começando depois da noite', () => {
    const s = normalizeSettings({ schema: 1, dayStart: 20 * 60, nightStart: 8 * 60 });
    expect(s.dayStart).toBe(360);
    expect(s.nightStart).toBe(1080);
  });

  it('valida lastLaunched', () => {
    expect(normalizeSettings({ schema: 1, lastLaunched: { id: 'netflix', name: 'Netflix', at: 1 } }).lastLaunched).toEqual({ id: 'netflix', name: 'Netflix', at: 1 });
    expect(normalizeSettings({ schema: 1, lastLaunched: { id: '<script>', name: 'x', at: 1 } }).lastLaunched).toBeNull();
  });
});

describe('SettingsStore', () => {
  it('persiste e recarrega', () => {
    const mem = new MemoryStore();
    new SettingsStore(mem).update({ theme: 'dark', favorites: ['amazon'] });
    const again = new SettingsStore(mem).get();
    expect(again.theme).toBe('dark');
    expect(again.favorites).toEqual(['amazon']);
  });

  it('JSON corrompido volta ao padrão e reporta', () => {
    const mem = new MemoryStore();
    mem.data[SETTINGS_KEY] = '{oops';
    const errors: string[] = [];
    const s = new SettingsStore(mem, (m) => errors.push(m));
    expect(s.get()).toEqual(defaultSettings());
    expect(errors.length).toBe(1);
  });

  it('armazenamento cheio: continua funcionando em memória e marca volatile', () => {
    const mem = new MemoryStore();
    mem.failWrites = true;
    const s = new SettingsStore(mem, () => undefined);
    s.update({ effects: 'full' });
    expect(s.get().effects).toBe('full');
    expect(s.volatile).toBe(true);
  });

  it('sem armazenamento algum', () => {
    const s = new SettingsStore(null);
    expect(s.volatile).toBe(true);
    expect(s.update({ theme: 'light' }).theme).toBe('light');
  });
});
