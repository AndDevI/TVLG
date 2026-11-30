# Roteiro de teste na TV real (Fases 3, 4 e 5)

> **Pré-requisito:** Fase 0 concluída (`docs/compatibilidade/<modelo>.md` + `docs/performance/baseline.md`) e decisão GO.
> Nada aqui faz root nem mexe na Home da LG. Para desfazer qualquer passo, ver `docs/rollback.md`.

## A. Preparar (uma vez)

1. Na TV: LG Store → instalar **Developer Mode** → entrar com a conta LG Developer → **Dev Mode Status: ON** (a TV reinicia).
2. Abrir o Developer Mode de novo → **Key Server: ON** → anotar **IP** e **passphrase**.
3. No computador (mesma rede):
   ```bash
   cd apps/tv && npm ci && npm run check          # gera e valida build/*.ipk
   npx -p @webos-tools/cli@3.2.6 ares-setup-device  # adicionar a TV (nome sugerido: sala)
   npx -p @webos-tools/cli@3.2.6 ares-novacom --device sala --getkey   # pede a passphrase
   ```
4. **Desligar o Key Server** logo após o pareamento (com ele ligado, qualquer pessoa na rede que saiba a passphrase obtém a chave SSH).

## B. Instalar e abrir

```bash
scripts/install-dev.sh sala
```
O script valida o `.ipk`, instala com `ares-install` e abre com `ares-launch`.

## C. Checklist funcional — anotar ✅/❌ e evidência (foto) em `docs/compatibilidade/<modelo>.md`

| # | Teste | Esperado |
|---|---|---|
| 1 | Abrir o Jarvis OS | Home aparece sem travar; **sem** selo "Dados simulados" |
| 2 | Preferências → "Serviços webOS" | `disponíveis via PalmServiceBridge` |
| 3 | Preferências → "Descoberta de apps" | anotar: `listLaunchPoints` / `getAppLoadStatus` / `unverified` |
| 4 | Fileira "Seus aplicativos" | só apps **realmente instalados**; ícones da LG ou inicial legível |
| 5 | Abrir Netflix, YouTube, Prime, Spotify | o app abre; ao voltar, foco no mesmo tile |
| 6 | Abrir um app não instalado (se a lista for "não verificada") | mensagem clara, sem travar |
| 7 | LG Store e Configurações | abrem pelo tile **ou** mensagem de fallback |
| 8 | Setas, OK, **Voltar** | Voltar fecha telas secundárias; na Home não sai do app nem entra em laço |
| 9 | Magic Remote (ponteiro) | passar o cursor foca; clicar abre |
| 10 | Busca em "Todos" | OK abre o teclado virtual; ↓ sai do campo |
| 11 | Editar favoritos e Organizar | estrela liga/desliga; ←/→ move; persiste após reiniciar a TV |
| 12 | Tema automático | muda às 18:00/06:00 (ou ajustar os horários para testar) |
| 13 | Efeitos ECO/Equilibrado/Completo | orbe muda; nenhum engasgo visível |
| 14 | Wi-Fi desligado | Home abre igual; ícone de rede indica sem conexão |
| 15 | Botão Home da LG | volta para a Home **original** da LG (o app não assume o Home) |
| 16 | Quick Access: segurar tecla numérica dentro do Jarvis OS | atalho atribuído (§6 Fase 7, fallback) |

Para cada app aberto com sucesso, registre o **ID real** (Preferências → Eventos recentes mostra `Abriu <id>`) e atualize `verifiedOn` em `apps/tv/src/webos/catalog.ts`.

## D. Desempenho e estabilidade (Fase 5 — §6, "Testes obrigatórios")

Ligue **Preferências → Medidor de FPS** só durante a medição.

| # | Teste | Registro |
|---|---|---|
| 1 | 20 ciclos abrir/fechar o launcher | "Tempo até interativo" de cada ciclo (Eventos recentes) |
| 2 | 10 aberturas de cada app prioritário a partir do launcher | tempo + falhas |
| 3 | Sessão de 60 min alternando apps ↔ launcher | encerramentos; travamentos |
| 4 | Sem internet / rede lenta | Home abre? |
| 5 | Reinício a frio e retorno do modo de espera | app abre? preferências mantidas? |
| 6 | Comparar com `baseline.md` | **qualquer aumento de encerramentos ⇒ rollback** |

Inspeção remota quando houver suspeita (Web Inspector):
```bash
npx -p @webos-tools/cli@3.2.6 ares-inspect --device sala --app org.blacktechnologies.jarvisos --open
```

## E. Resultado

Consolidar em `docs/performance/resultados-mvp.md`: tabela antes/depois, perfil de efeitos recomendado para o modelo e lista de problemas reais.
