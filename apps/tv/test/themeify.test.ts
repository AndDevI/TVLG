import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { prefixNightSelector, themeify } from '../build/themeify';

const tokens = { day: { bg: '#fff', purple: '#65108F' }, night: { bg: '#000', purple: '#A45AE0' } };
const run = (css: string) => postcss([themeify(tokens)]).process(css, { from: undefined }).css;

describe('themeify (tema em tempo de build)', () => {
  it('troca var() pelo valor de dia e gera a regra de noite logo depois', () => {
    const out = run('.card{color:var(--purple);margin:0}');
    expect(out).toBe('.card{color:#65108F;margin:0}html.theme-night .card{color:#A45AE0}');
  });

  it('prefixa html/:root corretamente e mantém @media', () => {
    expect(prefixNightSelector('html')).toBe('html.theme-night');
    expect(prefixNightSelector(':root')).toBe('html.theme-night');
    expect(prefixNightSelector('html.fx-full body')).toBe('html.theme-night.fx-full body');
    expect(prefixNightSelector('.a .b')).toBe('html.theme-night .a .b');
    const out = run('@media (min-width:1px){html,body{background:var(--bg)}}');
    expect(out).toContain('html.theme-night,html.theme-night body{background:#000}');
  });

  it('nenhuma CSS variable sobra na saída', () => {
    expect(run('.x{box-shadow:0 0 0 1px var(--purple), 0 0 2px var(--bg)}')).not.toContain('var(');
  });

  it('falha o build em token desconhecido, fallback, custom property ou keyframes', () => {
    expect(() => run('.x{color:var(--nope)}')).toThrow(/desconhecido/);
    expect(() => run('.x{color:var(--bg, red)}')).toThrow(/fallback/);
    expect(() => run(':root{--bg:#123}')).toThrow(/custom properties/);
    expect(() => run('@keyframes k{from{color:var(--bg)}}')).toThrow(/keyframes/);
  });
});
