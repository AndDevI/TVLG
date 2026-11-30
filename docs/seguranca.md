# Segurança e privacidade

Invariantes do plano (§1.3 e §9) e **onde cada uma é garantida**.

| Regra | Garantia no projeto |
|---|---|
| Sem root, sem `exec`, sem shell | Só `luna://com.webos.applicationManager` (`launch`, `getAppLoadStatus`, `listLaunchPoints`) e `luna://com.webos.service.connectionmanager/getStatus`. A ponte (`src/webos/bridge.ts`) valida serviço/método por regex. O fallback `hbchannel/exec` do FreeMyTvWebOS **não** foi trazido (ADR-001). |
| Nenhuma Home/firmware alterada | O app é um web app comum. `restore-home.sh` **não existe** de propósito (§5: só depois de haver um método documentado para o firmware real). |
| Sem segredos no app | Nenhum token no código. `scripts/validate-release.mjs` reprova o `.ipk` que contenha padrões de token GitHub/AWS/Anthropic ou chave privada. |
| Sem telemetria / rede externa | Zero `fetch`/XHR no MVP (barrado por `scripts/compat-lint.mjs`). `index.html` não pode referenciar URL remota (validador). Diagnóstico só local (`localStorage`, 40 eventos, sem navegação do usuário). |
| Sem injeção de HTML | Dados do webOS (nomes, ícones) entram só via `textContent`/`img.src`. `innerHTML` é permitido apenas em `core/dom.ts` e `ui/orb.ts`, para constantes do código (verificado pelo lint). |
| IDs e parâmetros validados | `isValidAppId` antes de qualquer `launch`; `launchParams` só se vierem do próprio webOS e forem objeto simples; URLs de ícone só `file:`/`https:`/`data:image/png|jpeg`, sem aspas ou espaços. |
| Preferências não sensíveis | `localStorage` guarda tema, horários, favoritos e o último app — nada secreto. Schema versionado com migração (`src/services/settings.ts`). |
| Developer Mode | Key Server **desligado** após o pareamento (`docs/testes/roteiro-tv.md`). |
| CI com permissões mínimas | `.github/workflows/check.yml`: `permissions: contents: read`, sem secrets, só gera artefato. |
| OLED | Animação pausada após inatividade (ECO 1 min, Equilibrado 3 min, Completo 5 min) e tela escurecida após 10 min. Orbe com brilho moderado à noite. |
| Firmware | Não desativar atualizações. Antes de **qualquer** passo da Fase 7, registrar a versão e reavaliar a compatibilidade (§9). |

## Itens a decidir antes da Fase 6 (atualização remota)

- Host HTTPS (ex.: Cloudflare Pages) e **quem aprova** um release.
- Assinatura do manifesto: o `sha256` sozinho protege contra corrupção, **não** contra um host comprometido. Recomendação: assinatura Ed25519 com a chave pública embutida no `.ipk`.
- Verificar na TV se uma UI hospedada mantém acesso à `PalmServiceBridge`. Se não mantiver, a atualização remota fica restrita a tema/configuração (§4.4).
