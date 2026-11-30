# ADR-002 — Alvo de runtime: Chromium 38 (webOS 3.x) como piso, sem Vue, tema resolvido no build

- **Status:** aceito (30/11/2026). **Revisar quando a Fase 0 identificar o modelo**: se a TV for webOS 5+ (Chromium 68+), o piso pode subir e simplificar o build.
- **Contexto do plano:** §4.2 ("avaliar Vue 3 + Vite apenas se…"), §3.5, Fase 5.

## Contexto

O modelo da TV ainda não foi identificado (Fase 0 pendente). O sintoma relatado — **TV lenta, apps abrindo e fechando** — é típico de aparelhos LG de 2016–2019 com pouca RAM, que rodam webOS 3.x/4.x.

| webOS | Chromium do motor web (referência pública LG) |
|---|---|
| 3.x (2016–2017) | 38 |
| 4.x (2018–2019) | 53 |
| 5 (2020) | 68 |
| 6 (2021) | 79 |
| 22 / 23 / 24 | 87 / 94 / 108 |

Construir para o motor moderno e descobrir depois que a TV é webOS 3.x significaria reescrever CSS e JS. Construir para o piso custa um pipeline de build um pouco mais elaborado — pago uma vez só.

## Decisão

1. **Piso = Chromium 38.** Tudo que roda nele roda nos mais novos.
2. **Sem Vue.** Vue 3 depende de `Proxy` (Chromium 49+): não roda no webOS 3.x. Além disso, uma Home com cerca de 30 elementos não justifica ~35–50 KB de runtime reativo numa TV com pouca memória. Usamos TypeScript + DOM direto (`src/core/dom.ts`), só com `textContent` para dados.
3. **Pipeline de build** (`apps/tv/build/webos-legacy.ts`):
   - Vite gera **um único IIFE**: nada de `<script type="module">`, que o Chromium 38 ignora e que motores novos bloqueiam por CORS em `file://`.
   - Babel (`preset-env`, alvo `chrome 38`) converte a sintaxe para ES5, e **terser com `ecma: 5`** minifica.
   - A conversão roda em `generateBundle`: o Vite 8 reimprime o código no próprio `renderChunk`, e no spike o minificador padrão reintroduziu template literals.
   - O HTML final sai com `<script defer>`, sem `crossorigin`.
   - Descartado: `@vitejs/plugin-legacy`. No spike ele gerou 61 KB de polyfills + SystemJS e template literals no código final.
4. **Compatibilidade de API sem polyfills**, garantida em três camadas:
   - `tsconfig.json` com `lib: ES5 + ES2015.{Promise,Collection,Symbol,Iterable} + DOM`, de modo que `Array.prototype.find`, `Object.assign`, `includes`, `padStart` etc. **não compilam**;
   - `scripts/compat-lint.mjs` barra o que o typecheck não pega (`append`, `closest`, `fetch`, `async/await`, flex `gap`, grid, `min()`, `inset`, `innerHTML` fora de arquivos autorizados…);
   - `scripts/validate-release.mjs` faz o parse do JS final com **acorn em modo ES5** e reprova o `.ipk` em caso de falha.
5. **Tema resolvido no build** (`apps/tv/build/themeify.ts`): o CSS é escrito com `var(--token)` a partir de `src/themes/tokens.json`. O build troca cada `var()` pelo valor de **dia** e gera uma regra `html.theme-night …` com o valor de **noite**. **Zero CSS variables em runtime** (Chromium 38 não suporta). Trocar o tema é alternar uma classe.
6. **Prefixos:** o lightningcss (`cssTarget: chrome38`) gera `@-webkit-keyframes`/`-webkit-animation`, porque `animation` sem prefixo só existe a partir do Chromium 43. O validador confere isso.
7. **Escala:** o layout é desenhado em 1920×1080 com `1rem = 16px`, e o `font-size` do `<html>` acompanha o viewport real (`src/core/scale.ts`). Sem `transform: scale`, o texto continua nítido.

## Consequências

- Saída medida: **51 KB de JS + 18 KB de CSS** (17 KB + 4 KB gzip), `.ipk` de 102 KB.
- Quem contribuir precisa respeitar as regras do topo de `src/styles/base.css`. O `npm run check` falha se não respeitar.
- Se a TV for webOS 5+, este ADR pode ser substituído para permitir `async/await`, CSS variables em runtime etc. — **só com o modelo confirmado**.
