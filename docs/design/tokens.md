# Tokens de design

**Fonte única:** `apps/tv/src/themes/tokens.json`. Os valores-base vêm do plano §3.2. Os derivados (glow, soft, clear, orb-*) foram adicionados para o orbe e o foco.

> ⚠️ **Pendente:** a imagem aprovada (`Jarvis OS - visual aprovado.jpg`) **não estava disponível** no ambiente de desenvolvimento. O protótipo segue o contrato textual §3.1–3.5. A comparação lado a lado com a imagem (entrega da Fase 2) precisa ser feita: coloque a imagem em `docs/design/visual-aprovado.jpg` e ajuste os tokens.

| Token | Dia | Noite | Uso |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#000000` | fundo (uniforme, sem foto — §3.1) |
| `surface` | `#FCFAFD` | `#101014` | cartões, tiles |
| `surface-focus` | `#F6EFFA` | `#1A1420` | cartão/linha focados |
| `text` | `#2A1537` | `#F5F1F8` | texto |
| `muted` | `#6B6170` | `#A8A0AE` | texto secundário |
| `purple` | `#65108F` | `#A45AE0` | marca, foco, orbe |
| `gold` | `#C29520` | `#D8B45A` | detalhe do foco, acentos |
| `outline` | `#E9E1EC` | `#26212B` | bordas |
| `purple-glow` / `-soft` / `-clear` | α 0,16 / 0,55 / 0 | α 0,22 / 0,60 / 0 | halos e gradientes do orbe |
| `gold-glow` / `-soft` | α 0,20 / 0,70 | α 0,18 / 0,70 | aviso, anel pontilhado |
| `orb-core` / `orb-shine` | `#EBD9F7` / branco α 0,55 | `#B98AE8` / branco α 0,16 | núcleo luminoso (moderado à noite: OLED) |
| `shadow` / `scrim` | — | — | sombras e sobreposições |

## Como funciona

1. O CSS usa `var(--token)`.
2. O build (`apps/tv/build/themeify.ts`) substitui pelo valor de **dia** e gera `html.theme-night <seletor>` com o valor de **noite**.
3. O app alterna `theme-day`/`theme-night` no `<html>` por horário (06:00–17:59 dia, configurável) ou pela escolha do usuário (Claro/Escuro/Automático). Com o relógio inválido, mantém o último tema.

O build **falha** com token desconhecido, `var()` com fallback, custom property declarada no CSS ou `var()` dentro de `@keyframes`.

## Layout (1920×1080, 1rem = 16px)

| Faixa | Altura | Conteúdo |
|---|---|---|
| Topo (54–134 px, ~12%) | 5rem | hora/data · JARVIS OS · rede/busca/config |
| Orbe (134–470 px, ~31%) | 21rem | saudação à esquerda, orbe ao centro |
| Cartões (486–670 px, ~17%) | 11,5rem | Casa inteligente · Continuar assistindo · Câmeras |
| Apps (702–1048 px, ~30%) | — | "Seus aplicativos": 8 favoritos + "Todos" |

Margens laterais de 6rem (5%, área segura de overscan). Capturas do protótipo: `docs/design/prototipo/`.
