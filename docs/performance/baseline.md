# Linha de base de desempenho — webOS original (ANTES do Jarvis OS)

> Fase 0 do plano (§2.1). Medir **antes** de instalar qualquer coisa. Cronômetro do celular serve; filmar a tela em câmera lenta é melhor.
> Sem números estimados: quem não mediu escreve `N/D`. Modelo/firmware: ver `docs/compatibilidade/<modelo>.md`.

## Condições do teste

| Item | Valor |
|---|---|
| Data / hora | |
| Quick Start+ | ligado / desligado |
| Ciclo de energia completo (10 min fora da tomada) antes? | sim / não |
| Rede | |
| Apps abertos em segundo plano | |

## 1. Tempo da TV desligada até navegação utilizável (5×)

| # | segundos |
|---|---|
| 1 | |
| 2 | |
| 3 | |
| 4 | |
| 5 | |
| **mediana** | |

## 2. Botão Home até a Home ficar interativa (10×)

| # | s | # | s |
|---|---|---|---|
| 1 | | 6 | |
| 2 | | 7 | |
| 3 | | 8 | |
| 4 | | 9 | |
| 5 | | 10 | |
| **mediana** | | | |

## 3. Abertura de apps (5× cada; do OK até o conteúdo interativo)

| App | 1 | 2 | 3 | 4 | 5 | mediana |
|---|---|---|---|---|---|---|
| Netflix | | | | | | |
| YouTube | | | | | | |
| Prime Video | | | | | | |
| (app problemático) | | | | | | |

## 4. Encerramentos espontâneos (30 min por app problemático)

| App | Nº de encerramentos | Mensagem exata (foto) | Passos para reproduzir |
|---|---|---|---|
| | | | |

## 5. Após procedimentos oficiais não destrutivos (§2.2)

Repetir as tabelas 2 a 4 depois de: Quick Start+ OFF + 10 min fora da tomada → atualização de firmware (registrar a versão) → reinstalação só dos apps que falham.

| Medida | Antes | Depois |
|---|---|---|
| Home → interativa (mediana) | | |
| Netflix (mediana) | | |
| Encerramentos / 30 min | | |

## 6. Critério de passagem (§2.3)

- [ ] Apps estáveis no webOS original **ou** limitação documentada, com decisão do usuário de testar o launcher sem mexer na Home.
- Se o launcher piorar a taxa de fechamento → **reverter imediatamente** (`docs/rollback.md`).

---

## Comparação com o Jarvis OS (Fase 5 — preencher depois)

O próprio app mostra **"Tempo até interativo"** e um **medidor de FPS** opcional em Preferências. Os eventos ficam no diagnóstico local.

| Indicador | Meta provisória (§6 Fase 5) | Medido no Jarvis OS |
|---|---|---|
| Tempo até interativo (abertura quente) | ≤ 1,5 s | |
| Resposta do foco | ≤ 150 ms percebidos | |
| FPS no ECO | 30 sustentáveis | |
| Encerramentos de apps nativos | zero aumento vs. linha de base | |
| Memória em 60 min | sem crescimento contínuo | |
