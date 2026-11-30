# Comportamento do controle remoto

| Tecla | keyCode | Ação |
|---|---|---|
| ← ↑ → ↓ | 37–40 | navegação espacial pela geometria (`src/core/focus.ts`) |
| OK | 13 | ativa o item focado |
| Voltar | 461 (webOS) · Esc/Backspace no navegador | fecha a tela secundária; na Home **não faz nada** (evita laço com a Home da LG) |
| Ponteiro do Magic Remote | `mouseover` / `click` | passar o cursor foca, clicar ativa |

## Regras de navegação

- **←/→ só andam na mesma linha.** No fim da fileira o foco para, sem saltar na diagonal.
- **↑/↓** preferem o item alinhado. Se não houver, vão para o mais próximo (por exemplo, de um cartão para os botões do cabeçalho).
- O foco é uma **classe** (`is-focused`), não o foco nativo do DOM: `element.focus()` rola contêineres e desloca o layout na TV. O foco nativo só é usado no campo de busca, para abrir o teclado virtual.
- Cada tela lembra o último item focado. Ao voltar de outro app, o foco continua no tile que foi aberto.
- A fileira e a grade rolam com `transform` (sem `scrollLeft`), mantendo o item focado visível.

## Telas e ações

| Onde | OK | ←/→ | Voltar |
|---|---|---|---|
| Tile de app | abre o app (repetições ignoradas enquanto ele abre) | navega | — |
| "Todos" | abre a tela Todos os aplicativos | navega | — |
| Cartão Continuar | reabre o último app aberto pelo Jarvis; se não houver, leva à fileira | navega | — |
| Cartões Casa/Câmeras | aviso honesto "não configurada" | navega | — |
| Busca | edita o texto (teclado virtual); ↑/↓ saem do campo | move o cursor do texto | sai do campo |
| Linha de preferência ajustável | avança o valor | diminui/aumenta o valor | volta à Home |
| Restaurar padrões | exige **dois OKs** seguidos | — | — |
| Modo Organizar | pega/solta o tile | move o tile pego | solta / conclui e salva |

## Inatividade

| Nível de efeitos | Orbe pausa após | Tela escurece após |
|---|---|---|
| Econômico (padrão) | 1 min | 10 min |
| Equilibrado | 3 min | 10 min |
| Completo | 5 min | 10 min |

Qualquer tecla ou movimento do ponteiro reativa. A primeira tecla depois do escurecimento só acorda a tela, sem executar a ação.
