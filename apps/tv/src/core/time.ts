/**
 * Relógio, saudação e tema automático (plano §3.4). Sem Intl: o suporte a
 * locale pt-BR não é garantido no motor web da TV; os nomes ficam aqui.
 */
export type ThemeName = 'day' | 'night';
export type ThemePref = 'auto' | 'light' | 'dark';

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export const DEFAULT_DAY_START = 6 * 60; // 06:00
export const DEFAULT_NIGHT_START = 18 * 60; // 18:00

function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

export function formatTime(d: Date): string {
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

export function formatMinutes(total: number): string {
  return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
}

export function formatDate(d: Date): string {
  return WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()];
}

/** TVs sem rede costumam iniciar em 1970/2000 até sincronizar o relógio. */
export function isClockPlausible(d: Date): boolean {
  const y = d.getFullYear();
  return !isNaN(y) && y >= 2024 && y <= 2100;
}

export function greeting(d: Date): string {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'Bom dia.';
  if (h >= 12 && h < 18) return 'Boa tarde.';
  return 'Boa noite.';
}

export function resolveTheme(
  pref: ThemePref,
  now: Date,
  dayStart: number,
  nightStart: number,
  lastTheme: ThemeName,
): ThemeName {
  if (pref === 'light') return 'day';
  if (pref === 'dark') return 'night';
  if (!isClockPlausible(now)) return lastTheme;
  let ds = dayStart;
  let ns = nightStart;
  if (!(ds >= 0 && ns <= 24 * 60 && ds < ns)) {
    ds = DEFAULT_DAY_START;
    ns = DEFAULT_NIGHT_START;
  }
  const m = now.getHours() * 60 + now.getMinutes();
  return m >= ds && m < ns ? 'day' : 'night';
}

export function msUntilNextMinute(d: Date): number {
  return (60 - d.getSeconds()) * 1000 - d.getMilliseconds() + 50;
}
