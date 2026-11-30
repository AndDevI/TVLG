import { transformAsync } from '@babel/core';
import { minify } from 'terser';
import type { Plugin } from 'vite';

/**
 * Saída compatível com o motor web mais antigo que suportamos
 * (webOS 3.x = Chromium 38; ver docs/adr/ADR-002-alvo-de-runtime.md).
 *
 * - Um único bundle IIFE (sem ES modules: <script type="module"> não roda no
 *   Chromium 38 e é bloqueado por CORS em file:// nos motores novos).
 * - Babel converte a sintaxe para ES5; terser minifica com ecma 5 (o
 *   minificador padrão reintroduz template literals — visto no spike).
 * - Sem polyfills automáticos: a compatibilidade de API é garantida pelo
 *   tsconfig (lib ES5 + DOM) e por scripts/compat-lint.mjs.
 * - HTML final sem `type="module"` e sem `crossorigin`; script com `defer`.
 */
export const LEGACY_BROWSER_TARGET = 'chrome 38';

export function webosLegacy(): Plugin {
  return {
    name: 'jarvis-webos-legacy',
    apply: 'build',
    enforce: 'post',
    config() {
      return {
        build: {
          target: 'es2015',
          minify: false,
          cssMinify: 'lightningcss',
          cssTarget: 'chrome38',
          cssCodeSplit: false,
          modulePreload: false,
          assetsInlineLimit: 0,
          rollupOptions: {
            output: { format: 'iife' },
          },
        },
      };
    },
    // generateBundle roda depois de TODOS os renderChunk (o Vite 8 reimprime
    // o código no seu próprio renderChunk; aqui ninguém mexe mais).
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        for (const name of Object.keys(bundle)) {
          const item = bundle[name];
          if (item.type !== 'chunk') continue;
          item.code = await toEs5(item.code);
          item.map = null;
        }
      },
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html
          .replace(/<script type="module" crossorigin src=/g, '<script defer src=')
          .replace(/<script type="module" src=/g, '<script defer src=')
          .replace(/ crossorigin(="[^"]*")?/g, '');
      },
    },
  };
}

/** Babel (sintaxe → ES5) + terser (ecma 5), tudo dentro de um IIFE. */
export async function toEs5(code: string): Promise<string> {
  const babel = await transformAsync(code, {
    babelrc: false,
    configFile: false,
    sourceType: 'script',
    compact: false,
    presets: [['@babel/preset-env', { targets: LEGACY_BROWSER_TARGET, modules: false, loose: true, bugfixes: true }]],
  });
  if (!babel || typeof babel.code !== 'string') throw new Error('[webos-legacy] Babel não retornou código');
  // Os helpers do Babel ficam no topo do script: o IIFE evita vazá-los no escopo global.
  const wrapped = '(function(){\n' + babel.code + '\n})();';
  const out = await minify(wrapped, { ecma: 5, compress: { passes: 2 }, mangle: true, format: { comments: false } });
  if (typeof out.code !== 'string') throw new Error('[webos-legacy] terser não retornou código');
  return out.code;
}

