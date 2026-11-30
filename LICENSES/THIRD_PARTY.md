# Terceiros

## Incluído no pacote da TV (`.ipk`)

| Componente | Licença | Observação |
|---|---|---|
| Funções auxiliares do Babel (inseridas pelo build ES5) | MIT — © Sebastian McKenzie e colaboradores | geradas por `@babel/preset-env` dentro do bundle |

Nenhuma fonte, imagem ou logo de terceiros é empacotada. Os ícones dos apps vêm do próprio webOS em tempo de execução. Os ícones do Jarvis OS são gerados por `scripts/gen-icons.mjs`.

## Ferramentas de desenvolvimento (não vão para a TV)

Vite, Rolldown, lightningcss, TypeScript, Vitest, jsdom, terser, acorn, postcss, Babel — ver `apps/tv/package.json`. Todas sob licenças permissivas (MIT/BSD/Apache-2.0/MPL-2.0 no caso do lightningcss).

## Referências e créditos

- **FreeMyTvWebOS** — https://github.com/danielthejoker18/FreeMyTvWebOS (MIT). Fonte de aprendizados técnicos: fluxo de `launch`/`listLaunchPoints`, catálogo público de IDs de apps, limitações do Chromium 38 e a correção de mtime no `.ipk`. **Nenhum código foi copiado.** Ver `docs/adr/ADR-001-base-do-projeto.md`.
- **LG webOS TV Developer** — referências de `appinfo.json` e do Application Manager.

Nomes de apps (Netflix, YouTube, Prime Video, Spotify etc.) são marcas dos respectivos donos. Aparecem apenas para identificar o app que será aberto.
