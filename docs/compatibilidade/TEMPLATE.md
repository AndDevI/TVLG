# Compatibilidade — `<MODELO>` (copie este arquivo para `docs/compatibilidade/<modelo>.md`)

> Fase 0 do plano (§1.1). **Não adivinhar**: o que não puder ser verificado fica `N/D`, junto com o motivo.
> Data da coleta: `AAAA-MM-DD` · Responsável: `…`

## 1. Identificação

| Item | Valor | Como foi obtido (evidência) |
|---|---|---|
| Fabricante / modelo completo | | foto da etiqueta traseira ou Configurações → Suporte → Informações da TV |
| Ano / linha comercial | | |
| Versão do webOS | | Configurações → Geral → Sobre esta TV |
| Versão exata do software/firmware | | idem |
| Chipset / RAM | N/D | só se aparecer em fonte verificável |
| Painel (OLED / LCD) | | importante para a proteção contra imagem estática (§1.3) |
| Resolução física | | |
| Viewport reportado pelo app | | Jarvis OS → Preferências → "Resolução" |
| Chromium do motor web | | Jarvis OS → Preferências → "Plataforma" |
| Tipo de controle | | Magic Remote / D-pad simples; tem tecla numérica? tecla Home? |
| Armazenamento livre | | se exibido |
| Rede | | Wi-Fi 2,4/5 GHz ou cabo; intensidade |
| Developer Mode disponível na LG Store? | | |

## 2. Sintomas atuais (antes de qualquer instalação)

| App | Fecha sozinho? | Mostra aviso de memória? | Volta para a Home? | Foto/vídeo |
|---|---|---|---|---|
| Netflix | | | | |
| YouTube | | | | |
| Prime Video | | | | |
| … | | | | |

## 3. Matriz de recursos (preencher DEPOIS de instalar o app de teste — Fase 3/4)

| Recurso | Compatível | Método | Evidência | Restrição | Fallback |
|---|---|---|---|---|---|
| Instalar `.ipk` via Developer Mode | | `scripts/install-dev.sh` | | expira com a sessão dev | — |
| `applicationManager/launch` | | Luna (documentado) | | | mensagem de erro |
| `applicationManager/listLaunchPoints` | | Luna (não documentado) | Preferências → "Descoberta de apps" = `listLaunchPoints` | | `getAppLoadStatus` |
| `applicationManager/getAppLoadStatus` | | Luna (documentado, webOS 4.0+) | Descoberta = `getAppLoadStatus` | | lista não verificada |
| Ícones vindos do webOS | | `largeIcon`/`icon` do launch point | | | inicial do nome |
| `connectionmanager/getStatus` (ícone de rede) | | Luna | | | `navigator.onLine` |
| Tecla Voltar (461) chega ao app | | `disableBackHistoryAPI: true` | | | |
| Magic Remote (ponteiro) | | `mouseover`/`click` | | | D-pad |
| `visibilitychange` ao abrir outro app | | evento DOM | FPS para / orbe pausa | | |
| `localStorage` persiste após reboot | | | Preferências → "salvas nesta TV" | | sessão apenas |
| Teclado virtual na busca | | foco nativo no `<input>` | | | |
| Quick Access (tecla numérica) | | segurar número no controle | | | atalho manual |
| IDs confirmados (catálogo) | | | anotar ID real de cada app → atualizar `verifiedOn` em `src/webos/catalog.ts` | | |

## 4. Root / Home (somente estudo — Fase 7, NÃO executar)

| Pergunta | Resposta | Fonte |
|---|---|---|
| Existe método de root legítimo para ESTE firmware exato? | | |
| `home-chooser` (webosbrew) suporta este firmware? | | |
| Procedimento de retorno à Home LG documentado e testável? | | |

## 5. Decisão GO / NO-GO

- [ ] **GO** para testar o launcher como app normal (Fase 3).
- [ ] **NO-GO**: motivo: `…`
