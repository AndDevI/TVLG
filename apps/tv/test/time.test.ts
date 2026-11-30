import { describe, expect, it } from 'vitest';
import { formatDate, formatMinutes, formatTime, greeting, isClockPlausible, msUntilNextMinute, resolveTheme } from '../src/core/time';

const at = (h: number, m = 0, y = 2026) => new Date(y, 10, 30, h, m, 0, 0);

describe('relógio e saudação', () => {
  it('formata hora e data em pt-BR sem Intl', () => {
    expect(formatTime(at(7, 5))).toBe('07:05');
    expect(formatDate(at(10))).toBe('segunda-feira, 30 de novembro');
    expect(formatMinutes(18 * 60 + 30)).toBe('18:30');
  });

  it('troca a saudação nos limites de horário', () => {
    expect(greeting(at(4, 59))).toBe('Boa noite.');
    expect(greeting(at(5))).toBe('Bom dia.');
    expect(greeting(at(11, 59))).toBe('Bom dia.');
    expect(greeting(at(12))).toBe('Boa tarde.');
    expect(greeting(at(17, 59))).toBe('Boa tarde.');
    expect(greeting(at(18))).toBe('Boa noite.');
  });

  it('detecta relógio não sincronizado', () => {
    expect(isClockPlausible(at(10, 0, 1970))).toBe(false);
    expect(isClockPlausible(at(10, 0, 2026))).toBe(true);
  });

  it('agenda o próximo tick logo após a virada do minuto', () => {
    const d = new Date(2026, 10, 30, 10, 0, 59, 900);
    expect(msUntilNextMinute(d)).toBe(150);
  });
});

describe('resolveTheme (plano §3.4)', () => {
  const DAY = 6 * 60;
  const NIGHT = 18 * 60;

  it('dia 06:00–17:59, noite 18:00–05:59', () => {
    expect(resolveTheme('auto', at(5, 59), DAY, NIGHT, 'day')).toBe('night');
    expect(resolveTheme('auto', at(6), DAY, NIGHT, 'night')).toBe('day');
    expect(resolveTheme('auto', at(17, 59), DAY, NIGHT, 'night')).toBe('day');
    expect(resolveTheme('auto', at(18), DAY, NIGHT, 'day')).toBe('night');
  });

  it('respeita Claro/Escuro forçados', () => {
    expect(resolveTheme('light', at(23), DAY, NIGHT, 'night')).toBe('day');
    expect(resolveTheme('dark', at(12), DAY, NIGHT, 'day')).toBe('night');
  });

  it('com relógio inválido usa o último tema salvo', () => {
    expect(resolveTheme('auto', at(12, 0, 1970), DAY, NIGHT, 'night')).toBe('night');
  });

  it('horários incoerentes voltam ao padrão', () => {
    expect(resolveTheme('auto', at(12), NIGHT, DAY, 'night')).toBe('day');
  });
});
