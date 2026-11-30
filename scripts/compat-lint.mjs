#!/usr/bin/env node
// Barra no código-fonte APIs/CSS que não existem no Chromium 38 (webOS 3.x)
// e que o typecheck (lib ES5 + DOM) não consegue pegar, além de innerHTML
// fora dos arquivos autorizados. Uso: node scripts/compat-lint.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps', 'tv', 'src');

const TS_RULES = [
  [/\.(append|prepend|before|after|replaceWith|replaceChildren)\(/, 'ChildNode/ParentNode.append & cia: Chromium 54+ (use appendChild/insertBefore)'],
  [/\.closest\(/, 'Element.closest: Chromium 41+ (use closestWithAttr)'],
  [/\.toggleAttribute\(/, 'toggleAttribute: Chromium 69+'],
  [/\bfetch\(/, 'fetch: Chromium 42+ (e o MVP não faz requisições de rede)'],
  [/\basync\s+(function|\(|[a-zA-Z_$][\w$]*\s*\()/, 'async/await exige regenerator-runtime (não incluso)'],
  [/\bawait\s/, 'async/await exige regenerator-runtime (não incluso)'],
  [/function\s*\*/, 'generators exigem regenerator-runtime (não incluso)'],
  [/\{\s*passive\s*:/, 'addEventListener com objeto de opções: Chromium 51+ (antes vira useCapture=true)'],
  [/scrollIntoView\(\s*\{/, 'scrollIntoView com opções: Chromium 61+'],
  [/\bfocus\(\s*\{/, 'focus({preventScroll}): Chromium 64+'],
  [/\.classList\.(replace|toggle)\([^)]*,/, 'classList.replace / toggle(força): use toggleClass'],
  [/\bnew\s+(URL|URLSearchParams|IntersectionObserver|ResizeObserver)\b/, 'API indisponível no Chromium 38'],
  [/\bIntl\./, 'Intl pt-BR não é garantido na TV (use src/core/time.ts)'],
  [/\bextends\s+(Error|Array|Map|Set|Promise)\b/, 'subclasse de built-in quebra instanceof após ES5'],
];
const INNER_HTML_ALLOWED = new Set(['core/dom.ts', 'ui/orb.ts']);

const CSS_RULES = [
  [/(^|[;{\s])gap\s*:/, 'flex/grid gap: Chromium 84+ (use margin)'],
  [/display\s*:\s*(inline-)?grid/, 'CSS grid: Chromium 57+'],
  [/aspect-ratio\s*:/, 'aspect-ratio: Chromium 88+'],
  [/\b(clamp|min|max)\(/, 'min()/max()/clamp(): Chromium 79+'],
  [/:(is|where|has|focus-visible)\(/, 'seletor moderno sem suporte no Chromium 38'],
  [/conic-gradient\(/, 'conic-gradient: Chromium 69+'],
  [/\binset\s*:/, 'inset: Chromium 87+ (use top/right/bottom/left)'],
  [/@container|@layer/, 'container queries / cascade layers sem suporte'],
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const problems = [];
for (const file of walk(SRC)) {
  const rel = relative(SRC, file).split('\\').join('/');
  if (!/\.(ts|css)$/.test(rel) || rel.endsWith('.d.ts')) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  const rules = rel.endsWith('.css') ? CSS_RULES : TS_RULES;
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '');
    if (/^\s*\*/.test(line)) return; // comentário de bloco
    for (const [re, why] of rules) if (re.test(code)) problems.push(`${rel}:${i + 1}  ${why}\n      ${line.trim()}`);
    if (rel.endsWith('.ts') && /\.innerHTML\s*=/.test(code) && !INNER_HTML_ALLOWED.has(rel)) {
      problems.push(`${rel}:${i + 1}  innerHTML só é permitido em ${[...INNER_HTML_ALLOWED].join(', ')} (constantes do código)\n      ${line.trim()}`);
    }
  });
}

if (problems.length) {
  console.error('[compat-lint] ' + problems.length + ' problema(s):\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('[compat-lint] OK — nenhum uso incompatível com Chromium 38 encontrado');
