# Integração futura com o Jarvis residencial (Fase 8 — preparada, NÃO implementada)

O launcher funciona **100% sem servidor Jarvis**. Esta é só a costura deixada pronta.

## O que já existe no código

- `apps/tv/src/assistant/provider.ts`
  - `AssistantProvider`: `state()`, `subscribe()`, `connect()`, `disconnect()`.
  - Eventos reservados: `assistant:connected`, `assistant:state`, `assistant:notification`.
  - `DisabledProvider` (em uso): não abre conexão, microfone nem rede; `connect()` é rejeitado.
- Os cartões **Casa inteligente** e **Câmeras** mostram estados honestos ("Não configurada", "Câmeras não configuradas").
- O orbe anima em `idle` sem depender de nenhum assistente.
- Preferências → "Assistente Jarvis: desativado nesta versão".

## Contrato proposto para quando for autorizado

| Tema | Proposta |
|---|---|
| Transporte | WebSocket **na rede local** com o Jarvis Core (nunca exposto à internet). Endereço configurável em Preferências; sem endpoint padrão. |
| Pareamento | Código de 6 dígitos exibido na TV e confirmado no servidor → credencial **por dispositivo**, revogável. **Nunca** token de IA embutido no app. |
| Estados do orbe | `assistant:state` → `idle`/`listening`/`thinking`/`speaking`/`error`, mapeados para classes do orbe (hoje: `idle`, `focus`, `launching`, `error`). |
| Microfone | Fora de escopo até decisão explícita do proprietário (§13). |
| Câmeras / Home Assistant | O servidor faz a integração; a TV só exibe um resumo e abre a visualização sob demanda (nada de streaming permanente no launcher — §6 Fase 5). |
| Falha | Servidor fora do ar = cartões voltam a "não configurado" e o orbe fica em `idle`. A Home nunca espera pela rede. |
