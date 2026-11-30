# Rollback

> Regra do plano (§2.3 e §11): se o launcher **piorar** a taxa de fechamento de apps, a abertura ou a responsividade → reverter **imediatamente**.

## 1. App de teste (`.ipk` via Developer Mode) — o único instalado hoje

A Home da LG **nunca** é alterada nesta fase, então o rollback é só remover o app:

- **Pela TV:** Home LG → editar apps → remover **Jarvis OS**.
- **Pelo computador:**
  ```bash
  npx -p @webos-tools/cli@3.2.6 ares-install --device sala --remove org.blacktechnologies.jarvisos
  ```
- **Voltar a uma versão anterior:** gerar o `.ipk` da tag anterior (`git checkout vX.Y.Z && cd apps/tv && npm ci && npm run ipk`) e reinstalar com `scripts/install-dev.sh`. As preferências ficam no `localStorage` do app: o schema é migrado ao subir de versão; ao **descer**, campos desconhecidos são ignorados e os inválidos voltam ao padrão.
- **Preferências corrompidas:** Preferências → "Restaurar padrões do Jarvis OS" (OK duas vezes).

## 2. Desligar o Developer Mode

Developer Mode → Dev Mode Status **OFF**. Apps de desenvolvimento deixam de abrir ou são removidos pela LG quando a sessão expira (§8.3). Isso também serve de rollback.

## 3. UI hospedada (Fase 6 — ainda não implementada)

Planejado: manifesto `stable` com `version` + `sha256`. Se a nova versão falhar no health check, o shell local volta para a última versão válida em cache. **A especificar e testar antes de ativar.**

## 4. Home/root (Fase 7 — NÃO implementada, condicional)

Sem procedimento escrito e **testado** para o modelo/firmware exato, não se instala hook algum. A Home original deve continuar disponível. Se algum dia for implementado: desativar a troca da Home **antes** de remover o app (§6 Fase 7, passo 5).

## 5. Emergência

Se serviços essenciais da LG falharem: voltar à Home e à instalação oficiais. **Sem reset de fábrica** sem backup e consentimento explícito do proprietário.
