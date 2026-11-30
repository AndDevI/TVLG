import type { AtRule, Container, Plugin, Rule } from 'postcss';

/**
 * Tema em tempo de build.
 *
 * Chromium 38 (webOS 3.x) não suporta CSS custom properties. Em vez de
 * resolver var() em runtime, este plugin:
 *   1. substitui cada var(--token) pelo valor de DIA na regra original;
 *   2. insere logo depois uma cópia da regra, com só as declarações temáticas,
 *      prefixada por `html.theme-night` e com os valores de NOITE.
 * Trocar de tema = alternar uma classe no <html>. Custo zero em runtime.
 *
 * Regras rígidas (erro de build em vez de falha silenciosa na TV):
 *   - token desconhecido;
 *   - var() com fallback (`var(--a, red)`);
 *   - declaração de custom property (`--x: ...`) no CSS;
 *   - var() dentro de @keyframes (não dá para tematizar por classe).
 */
export type ThemeTokens = { day: Record<string, string>; night: Record<string, string> };

const VAR_RE = /var\(\s*--([a-z0-9-]+)\s*(,[^)]*)?\)/gi;
const NIGHT_ROOT = 'html.theme-night';

export function prefixNightSelector(selector: string): string {
  const s = selector.trim();
  if (s === ':root' || s === 'html') return NIGHT_ROOT;
  if (s.indexOf(':root') === 0) return NIGHT_ROOT + s.slice(5);
  if (/^html(?![\w-])/.test(s)) return NIGHT_ROOT + s.slice(4);
  return NIGHT_ROOT + ' ' + s;
}

function insideKeyframes(node: Container | undefined): boolean {
  let cur: Container | undefined = node;
  while (cur) {
    if (cur.type === 'atrule' && /keyframes$/i.test((cur as AtRule).name)) return true;
    cur = cur.parent as Container | undefined;
  }
  return false;
}

export function themeify(tokens: ThemeTokens): Plugin {
  const known = Object.keys(tokens.day);
  for (const k of known) {
    if (!(k in tokens.night)) throw new Error(`[themeify] token "${k}" sem valor noturno`);
  }

  function resolve(value: string, mode: 'day' | 'night', where: string): string {
    return value.replace(VAR_RE, (_m, name: string, fallback: string | undefined) => {
      if (fallback) throw new Error(`[themeify] var() com fallback não suportado em ${where}`);
      const table = tokens[mode];
      if (!(name in table)) throw new Error(`[themeify] token desconhecido --${name} em ${where}`);
      return table[name];
    });
  }

  return {
    postcssPlugin: 'jarvis-themeify',
    Once(root) {
      root.walkDecls((decl) => {
        if (decl.prop.indexOf('--') === 0) {
          throw decl.error('[themeify] não declare custom properties no CSS; use src/themes/tokens.json');
        }
      });

      const rules: Rule[] = [];
      root.walkRules((rule) => {
        let themed = false;
        rule.each((n) => {
          if (n.type === 'decl') {
            VAR_RE.lastIndex = 0;
            if (VAR_RE.test(n.value)) themed = true;
          }
        });
        if (!themed) return;
        if (insideKeyframes(rule.parent as Container)) {
          throw rule.error('[themeify] var() dentro de @keyframes não é suportado');
        }
        rules.push(rule);
      });

      for (const rule of rules) {
        const where = rule.selector;
        const night = rule.clone({ selectors: rule.selectors.map(prefixNightSelector) });
        night.each((n) => {
          if (n.type !== 'decl') {
            n.remove();
            return;
          }
          VAR_RE.lastIndex = 0;
          if (!VAR_RE.test(n.value)) {
            n.remove();
            return;
          }
          n.value = resolve(n.value, 'night', where);
        });
        rule.each((n) => {
          if (n.type === 'decl') n.value = resolve(n.value, 'day', where);
        });
        rule.after(night);
      }
    },
  };
}
themeify.postcss = true;
