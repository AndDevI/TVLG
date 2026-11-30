# ADR-001 — Base do projeto: app próprio (Opção B), aproveitando aprendizados do FreeMyTvWebOS

- **Status:** aceito (30/11/2026) — revisar após a Fase 0 se o modelo da TV mudar alguma premissa.
- **Contexto do plano:** §4.3 e Fase 1.

## Contexto

O plano exige decidir, com evidência, entre **forkar** o FreeMyTvWebOS (Opção A) ou **escrever um app próprio** (Opção B).

Auditoria feita no commit `7c5bc06` (25/11/2026) de `danielthejoker18/FreeMyTvWebOS`, licença MIT.

| Item | Achado |
|---|---|
| Estrutura | Um único `app/index.html` de **2.889 linhas / 145 KB** (HTML+CSS+JS juntos) + `webOSTV.js` oficial da LG (13,8 KB minificado). |
| Escopo | Clima (Open-Meteo), geolocalização por IP (ipapi.co), tendências (TMDB/TVMaze), screensaver, HDMI, 5 idiomas — tudo **fora** do escopo do MVP (plano Fase 1: "eliminar clima, tendências, geolocalização, TMDB…"). |
| Rede | 4 serviços externos e `setInterval` de 30 e 60 min para clima/tendências. O plano proíbe fetch periódico no MVP (§6 Fase 5). |
| Lançamento | `luna://com.webos.applicationManager/launch` com timeout de 8 s e bloqueio de toques repetidos. **Fallback** para `luna://org.webosbrew.hbchannel.service/exec` montando um comando de shell (`luna-send-pub`) — **exige root/Homebrew Channel**. |
| Descoberta | `listLaunchPoints`; quando negado (relatado no webOS "SDK 10.x"), conecta no **WebSocket SSAP local** `ws://127.0.0.1:3000` com pareamento por prompt na tela e guarda o `client-key` no `localStorage`. |
| Compatibilidade | Commit recente corrigiu o **webOS 3.x (Chromium 38)**: sem `NodeList.forEach`, `Element.closest`, CSS variables, `KeyboardEvent.key`; SVG em `<img>` não pinta. |
| Empacotamento | `ares-package` + correção de **mtime zero** no tar (o pkgverifier do webOS 5.x recusa: "ipk verified failed"); empacotador Python de fallback. |
| Permissões | `requiredPermissions: ["applications", "applications.launcher", "system.notifications"]` — **não documentadas** na referência de `appinfo.json` da LG TV. |
| Licenças de marca | Logos via Simple Icons (CC0) e Wikimedia (PD-textlogo); marcas continuam dos donos. |

## Decisão

**Opção B — app próprio, pequeno e modular**, reaproveitando **conhecimento** (não código) do FreeMyTvWebOS:

| Aprendizado aproveitado | Onde está no nosso código |
|---|---|
| `launch` com timeout e bloqueio de repetição | `src/webos/applicationManager.ts`, `src/app.ts` (`launching`) |
| `listLaunchPoints` com `appId \|\| id`, `largeIcon \|\| icon`, `folderPath`, filtro de `systemApp` | `src/webos/appDiscovery.ts` |
| Lista de IDs comunitários (netflix, youtube.leanback.v4, amazon…) | `src/webos/catalog.ts` — **marcados como não verificados** |
| `keyCode` 461 = Voltar; sem `KeyboardEvent.key` no Chromium 38 | `src/core/keys.ts` |
| Restrições do Chromium 38 | `docs/adr/ADR-002-alvo-de-runtime.md`, `scripts/compat-lint.mjs` |
| mtime ≠ 0 no `.ipk` | `scripts/lib/ipk.mjs` |

**Explicitamente NÃO trazidos:**

- Fallback `hbchannel/exec` (root + shell) — viola §1.3 e §4.3 ("não copiar receitas de root").
- Toda rede externa (clima, IP, TMDB, TVMaze) — fora do escopo (§13).
- SSAP `ws://127.0.0.1:3000` — **adiado**. É um caminho legítimo (o usuário aceita o prompt), mas abre o socket de controle remoto da TV e persiste uma credencial (`client-key`) no `localStorage`. O plano prevê, para versões que bloqueiem a listagem, **catálogo + `getAppLoadStatus` + configuração manual**, e é isso que implementamos. Reavaliar só se a Fase 0 mostrar que `listLaunchPoints` é negado **e** o modelo for anterior ao webOS 4.0 (onde `getAppLoadStatus` não existe).
- `webOSTV.js` vendorizado — usamos a `PalmServiceBridge` nativa diretamente (é o que o `webOSTV.js` faz por baixo), com preferência automática pelo `webOS.service.request` se a biblioteca oficial for incluída no futuro.

## Comparativo de evidência

| Critério | Opção A (fork) | Opção B (próprio) — medido |
|---|---|---|
| Tamanho do app | ~145 KB de HTML + 13,8 KB webOSTV.js + SVGs | **51 KB JS + 18 KB CSS** (ES5, minificado) |
| Chamadas de rede no boot | 2–4 serviços externos | **0** (só consulta local de rede para o ícone) |
| Timers permanentes | relógio a cada 1 s, clima 30 min, tendências 60 min | **1 timer alinhado ao minuto**, parado em segundo plano |
| Testes automatizados | browser test + checks de repositório | **62 testes unitários** + validação do `.ipk` |
| Remoção de escopo necessária | grande (clima/tendências/HDMI/i18n entrelaçados num arquivo) | nenhuma |
| Visual aprovado | "vidro fosco" azul — reescrita total de UI | construído direto do contrato §3 |

## Consequências

- Manutenção é nossa; em troca, o código é ~3× menor e cada módulo tem teste.
- **Nada do que depende da TV real está provado ainda**: `listLaunchPoints`, `getAppLoadStatus`, IDs de apps, ícones, `requiredPermissions`. O roteiro de verificação está em `docs/testes/roteiro-tv.md`.
- Crédito ao FreeMyTvWebOS em `LICENSES/THIRD_PARTY.md`.
