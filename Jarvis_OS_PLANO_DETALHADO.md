# JARVIS OS — Plano detalhado de desenvolvimento para TV LG webOS

> **Documento de implementação — v1.0 | 30/11/2026**  
> **Status:** planejamento técnico, sem alterações realizadas na TV nem no GitHub.  
> **Prioridade atual:** launcher leve, bonito, funcional e estável. **A integração com a IA Jarvis NÃO faz parte do primeiro lançamento.**  
> **Regra principal:** preservar aplicativos, loja, serviços e atualizações da LG. Nenhuma modificação destrutiva ou root antes de verificar a compatibilidade e medir a estabilidade da TV.

---

## 0. Resumo executivo

Desenvolver um aplicativo **Jarvis OS** para funcionar **diretamente na TV LG com webOS**, controlado pelo controle remoto, com o visual já aprovado pelo proprietário. O aplicativo precisa funcionar **sem HDMI, sem espelhamento e sem computador ligado** para a navegação normal. No futuro, poderá usar Wi-Fi para conectar a um servidor residencial Jarvis, mas nesta primeira etapa será apenas um launcher personalizado.

**O resultado desejado é:**

1. Uma Home minimalista, com **fundo branco de manhã e preto à noite**, **roxo e dourado** como cores de destaque e o **orbe animado** do Jarvis no centro.
2. Faixa visível de aplicativos instalados: Netflix, YouTube, Prime Video, Spotify, Navegador, Câmeras, LG Store e Configurações, **somente quando presentes/lançáveis no modelo**; suportar outros apps.
3. Atalhos para **Casa inteligente**, **Continuar assistindo** e **Câmeras**, inicialmente com comportamentos honestos: nenhum dado ou integração falsos.
4. Abrir aplicativos nativos e possibilitar acesso à loja e configurações LG, **sem substituir o firmware da TV**.
5. Atualizar **layout, estilos, textos e animação** pela internet via fluxo **GitHub → build → hospedagem de assets → TV**, evitando reinstalação do `.ipk` quando a arquitetura e as permissões permitirem.
6. Avaliar substituição da Home original e redirecionamento do botão **Home** apenas **depois** de validar modelo, firmware, condições de root e plano de retorno seguro.
7. **Investigar primeiro** a lentidão atual e os aplicativos que estão abrindo e fechando: o launcher pode melhorar a navegação da Home, mas **não é uma correção garantida para falta de RAM, instabilidade do sistema ou falhas de apps**.

### Ordem obrigatória de execução

**Diagnóstico da TV → Protótipo local → Aplicativo real sem root → Integração LG → Desempenho → Publicação/atualização → Testes longos → Avaliação opcional do botão Home → Preparação para Jarvis futuro.**

> **Não trocar a Home padrão antes da etapa de estabilidade.** Se os apps continuarem fechando no webOS original, interromper a fase de alteração profunda e resolver o diagnóstico.

---

## 1. Premissas, riscos e verificações pendentes

### 1.1 Dados que devem ser coletados da TV

Registrar em `docs/compatibilidade/<modelo>.md`, **sem adivinhar**:

- [ ] Fabricante e **modelo completo** (foto da etiqueta ou informações do sistema).
- [ ] Versão do **webOS** e versão exata do **firmware/software**.
- [ ] Ano/modelo comercial; memória e chipset, **somente se verificáveis**.
- [ ] Resolução física, escala lógica disponível no navegador/web app.
- [ ] Tipo de controle (Magic Remote, D-pad, teclas numéricas, tecla Home).
- [ ] Status de updates do sistema e espaço de armazenamento livre, se exibido.
- [ ] Conexão Wi-Fi e intensidade/estabilidade da rede.
- [ ] Apps que fecham sozinhos; se exibem aviso de memória ou apenas retornam para a Home.
- [ ] Disponibilidade do aplicativo **Developer Mode** na loja LG.
- [ ] Compatibilidade comprovada com recursos Luna necessários.
- [ ] Possibilidade real de root/launcher padrão (somente para estudo posterior).

**Resultado da etapa:** matriz de compatibilidade com colunas `recurso | compatível | método | evidência | restrição | fallback`.

### 1.2 Separar três conceitos

- **Aplicativo customizado sem root:** instalável/testável pelo modo desenvolvedor; **não assume oficialmente o botão Home**.
- **Launcher alternativo como Home padrão:** pode requerer **root** e mecanismo específico de versão; **não garantido para qualquer LG**.
- **Substituir o sistema operacional inteiro:** **fora do escopo**, porque prejudica o objetivo de manter loja, apps oficiais e firmware LG.

### 1.3 Invariantes de segurança

- Não formatar partições, não remover executáveis originais, não apagar o Home da LG.
- Não desativar DRM, verificação de assinaturas, atualizações críticas ou serviços essenciais do fabricante.
- Não aplicar scripts desconhecidos com privilégios elevados ou execução remota por `curl | sh`.
- Não habilitar SSH/root de forma persistente sem motivo, nem expor portas na internet.
- Nenhum token do GitHub, chave privada ou segredo de deploy dentro do app da TV.
- O botão **Home** deve ter procedimento explícito de restauração para a interface LG.
- Não pressupor que atualizar o firmware preservará root, hooks, aplicativo ou configurações.
- Se a TV for OLED, prever proteção contra imagens estáticas em permanência; evitar brilho elevado constante no orbe.

---

## 2. Diagnóstico obrigatório da lentidão atual (Fase 0)

O relato atual é: **TV lenta; certos aplicativos abrem e fecham**. Este é um problema diferente da aparência do launcher. Trabalhar nele antes da instalação.

### 2.1 Registrar linha de base

Criar `docs/performance/baseline.md` com:

- [ ] Tempo da TV desligada até a navegação ficar utilizável; 5 repetições.
- [ ] Tempo do botão Home até a Home ficar interativa; 10 repetições.
- [ ] Tempo para iniciar Netflix, YouTube e demais apps problemáticos; 5 repetições cada.
- [ ] Número de encerramentos espontâneos em **30 minutos por aplicativo problemático**.
- [ ] Mensagens exatas na tela (fotos) e sequência para reproduzir.
- [ ] Estado do **Quick Start+**, versão do sistema, Wi-Fi e armazenamento.
- [ ] Se disponível: memória total/livre, CPU, consumo do processo e logs com ferramentas oficiais; marcar `N/D` quando o firmware não expuser os dados.

### 2.2 Procedimentos oficiais não destrutivos

1. Desativar **Quick Start+** e desligar a TV da tomada por **10 minutos**; religar e repetir o teste.
2. Desativar recomendações/promoções da Home quando a opção estiver disponível.
3. Verificar atualização do firmware **antes de qualquer root** e registrar a versão; considerar o risco de compatibilidade futura.
4. Atualizar/reinstalar **somente** os aplicativos que falham, quando aplicável.
5. Desinstalar apps **voluntariamente escolhidos pelo usuário** que não são usados; não remover componentes do sistema.
6. Verificar espaço livre e estabilidade do Wi-Fi; testar rede alternativa para separar rede de falha do aplicativo.
7. Se o problema persistir no sistema original, registrar o caso para suporte LG e avaliar diagnóstico de software/hardware. **Restauração de fábrica somente com autorização explícita, após backup das configurações.**

> Suporte LG: encerramento/reinicialização de apps pode ocorrer em condições de memória insuficiente; Quick Start+ OFF + ciclo completo de energia são ações de diagnóstico, não solução garantida.

### 2.3 Critério de passagem

- A TV abre e mantém os aplicativos usados no teste sem encerramentos indevidos recorrentes; **ou** existe diagnóstico documentado/limitação conhecida e o usuário decide testar apenas o launcher sem mexer na Home.
- Se o launcher piorar a taxa de fechamento, **reverter imediatamente**.

---

## 3. Referência visual aprovada (contrato de design)

**Fonte oficial:** imagem aprovada pelo usuário, salva como **`Jarvis OS - visual aprovado.jpg`** na pasta **`/Jarvis OS`** da Biblioteca. Também existe uma especificação anterior `Jarvis OS - especificacao visual.md`.

### 3.1 Regras visuais imutáveis até nova solicitação

- Fundo **branco uniforme** durante o dia e **preto uniforme** durante a noite: **NENHUMA paisagem, textura de casa ou foto no fundo**.
- Elementos do sistema em **roxo** e **dourado**; logos de apps mantêm suas cores originais.
- Layout widescreen para TV, em **pt-BR**, com espaçamento generoso e poucos elementos.
- Cabeçalho: hora e data à esquerda; **JARVIS OS** no centro; Wi-Fi, busca e configurações à direita.
- Saudação discreta à esquerda: `Bom dia. Sua casa, em harmonia.`; variantes boa tarde/boa noite.
- **Orbe central**, circular, luminoso, com rotação/pulsação suave em roxo e dourado.
- Três cartões horizontais: **Casa inteligente**, **Continuar assistindo**, **Câmeras**.
- Título **Seus aplicativos** e fileira grande, visível, navegável por controle remoto.
- Seleção do aplicativo com contorno roxo e detalhe dourado, sem animações exageradas.
- Sem publicidade, recomendações forçadas, carrosséis de conteúdo externo ou painéis adicionais não solicitados.

### 3.2 Paleta inicial editável

| Token | Dia | Noite | Uso |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#000000` | fundo principal |
| `--surface` | `#FCFAFD` | `#101014` | cartões |
| `--text` | `#2A1537` | `#F5F1F8` | texto |
| `--muted` | `#6B6170` | `#A8A0AE` | texto secundário |
| `--purple` | `#65108F` | `#A45AE0` | elementos do Jarvis |
| `--gold` | `#C29520` | `#D8B45A` | destaques secundários |
| `--outline` | `#E9E1EC` | `#26212B` | bordas |

> Paleta é ponto de partida de implementação; ajustar ao renderizado na TV para corresponder à imagem, inclusive contraste e HDR/SDR. Não mudar a identidade aprovada sem decisão explícita.

### 3.3 Layout e ergonomia

- Projetar em coordenadas de referência **1920 × 1080**, respeitando `safe-area` e overscan; testar também 1280 × 720 e o viewport reportado pela TV.
- Topo ~12% da tela, orbe/cumprimento ~31%, cartões ~17%, barra de apps ~30%, margens e respiro no restante; números apenas orientativos.
- Até oito atalhos visíveis em 1080p; mais apps em **rolagem horizontal** ou tela secundária “Todos os aplicativos”.
- Botões grandes, foco bem destacado, títulos sem truncar inadequadamente, textos legíveis a 2–3 m.
- Navegação por D-pad (↑ ↓ ← → OK Voltar) e cursor do Magic Remote se disponível.
- Foco retorna para o último app selecionado ao voltar de um serviço, quando o ciclo de vida permitir.

### 3.4 Modos dia/noite

- **Padrão**: horário local da TV (ex.: dia 06:00–17:59; noite 18:00–05:59), configurável.
- Opção futura `seguir nascer/pôr do sol`, **não depende de internet no MVP**.
- Permitir forçar `Claro`, `Escuro` ou `Automático`.
- Mudança suave (~250–500 ms), sem transição excessivamente pesada; desativar se modo desempenho/redução de movimento estiver ativo.
- Caso relógio esteja inválido, usar último tema salvo e permitir troca manual.

### 3.5 Orbe animado do Jarvis

- **Sem IA nesta versão**: animação decorativa sutil com estados `idle`, `focus`, `launching`, `error`; não fingir que está ouvindo áudio.
- Renderização inicial preferencial em **CSS/SVG/Canvas 2D** com poucas camadas; comparar o custo de cada opção na TV real.
- **Evitar** vídeo 4K em loop, WebGL/shaders pesados, filtros de desfoque extensos, partículas em massa e múltiplas camadas de transparência.
- Animação de repouso reduzida ou pausada após inatividade; parar timers quando app perder visibilidade.
- Definir níveis `ECO`, `BALANCED`, `FULL` após medição; `ECO` será o padrão se a TV for lenta.
- O TikTok enviado é **referência de intenção de movimento**: não alegar equivalência exata sem receber/inspecionar o arquivo do vídeo. Nesta etapa, replicar o estilo da animação visual aprovada.

---

## 4. Arquitetura recomendada

### 4.1 Princípio

**O aplicativo deve abrir e mostrar apps mesmo sem servidor Jarvis ou internet.** Recursos de atualização remota podem precisar de rede, mas a experiência essencial deve ter fallback local.

```text
                         ┌───────────────────────────┐
                         │ GitHub privado (código)    │
                         │ PR → CI → release          │
                         └────────────┬──────────────┘
                                      │ build validado
                         ┌────────────▼──────────────┐
                         │ Host estático HTTPS        │
                         │ UI versionada + manifesto │
                         └────────────┬──────────────┘
                                      │ Wi-Fi / internet para atualizar
┌─────────────────────────────────────▼─────────────────────────┐
│ TV LG com webOS                                               │
│                                                               │
│  Jarvis OS (.ipk / shell local)                                │
│  ├── tela local de recuperação/offline                          │
│  ├── atualização da UI / cache versionado (se suportado)       │
│  ├── UI principal (HTML/CSS/JS; avaliar Vue mínimo)             │
│  ├── ponte webOS (`launch`, presença de apps, ciclo de vida)   │
│  ├── temas, atalhos, foco D-pad, configuração local             │
│  └── observabilidade/perfil ECO                                │
│          │                                                     │
│          └──── webOS original: apps, LG Store, configurações   │
└───────────────────────────────────────────────────────────────┘

FUTURO (fora do MVP): Wi-Fi local ↔ Jarvis Core ↔ Home Assistant/câmeras/IA.
```

### 4.2 Stack

- **Aplicativo webOS:** HTML5, CSS e JavaScript; avaliar **Vue 3 + Vite** apenas se o bundle, compatibilidade de runtime e uso de memória forem aceitáveis no hardware real.
- **Ponte de plataforma:** `webOSTV.js` e APIs Luna **oficialmente disponíveis para o contexto/permissões do app**, com adaptação por versão.
- **Persistência de preferências:** `localStorage` ou mecanismo permitido para preferências não secretas, com migração de schema; verificar retenção.
- **Atualizações:** GitHub Actions → hospedagem HTTPS estática (ex.: Cloudflare Pages/Workers ou outra escolhida); cache e validação de versão no app.
- **Backend Go:** **não necessário agora**. Criar apenas contratos/interfaces para integração futura.
- **Testes:** navegador desktop para layout; simulador LG para usabilidade; **TV real obrigatória** para recursos Luna, performance, ram e Home.

### 4.3 Decisão sobre o FreeMyTvWebOS

Referência: https://github.com/danielthejoker18/FreeMyTvWebOS

O repositório oferece uma base de **app `.ipk` sem root**, integração de lançamento por Luna, seleção de apps, navegação D-pad/Magic Remote e scripts de build/instalação. O código é publicado sob **MIT**.

**Estratégia:** fazer uma **análise de código e um protótipo funcional** antes de escolher entre:

- **Opção A — derivar/forkar:** conservar módulos bem implementados de lançamento de apps, navegação, empacotamento; substituir totalmente a UI conforme referência aprovada. Preservar licença MIT e avisos, conferir licenças de logos/assets.
- **Opção B — app próprio do zero:** construir camada webOS pequena quando for mais leve ou mais segura que incorporar a base existente.

Escolha por evidência em `docs/adr/ADR-001-base-do-projeto.md`, com comparativo de bundle, chamadas permitidas, estabilidade e tempo de manutenção. **Não copiar receitas de root do repositório como se fossem parte do MVP.**

### 4.4 Dualidade pacote local e atualização remota

A LG distingue **packaged web apps** (recursos dentro do `.ipk`) e **hosted web apps** (página remota carregada por app local). Para atualizações frequentes de UI, adotar **shell local de recuperação + recursos hospedados/versionados**, **desde que** a TV mantenha acesso necessário aos serviços webOS neste contexto.

**Prova de conceito obrigatória:**

1. Abrir uma UI hospedada via HTTPS.
2. Testar que o app consegue **listar/abrir apps** a partir da arquitetura escolhida.
3. Desligar o Wi-Fi: a tela de fallback local deve aparecer sem travar.
4. Simular versão remota corrompida: rejeitar a versão e recuperar a última boa.
5. Testar atualização, cache, reabertura e estabilidade do ciclo de vida.

**Fallback arquitetural:** se a página hospedada perder APIs/permissões ou causar lentidão, manter **launcher empacotado** e atualizar apenas configurações/temas remotos; mudanças de lógica exigirão novo `.ipk`.

---

## 5. Estrutura sugerida do repositório

Nome sugerido: `Black-Technologiess/Jarvis_OS_LG` (ainda não criado). Não misturar com os repositórios do Tracer.

```text
Jarvis_OS_LG/
├── README.md
├── LICENSES/
├── docs/
│   ├── requisitos.md
│   ├── compatibilidade/
│   ├── performance/
│   │   ├── baseline.md
│   │   ├── resultados-mvp.md
│   │   └── regressao.md
│   ├── adr/
│   ├── design/
│   │   ├── visual-aprovado.jpg
│   │   ├── tokens.md
│   │   └── comportamento-controle.md
│   ├── testes/
│   ├── seguranca.md
│   ├── rollback.md
│   └── integracao-jarvis-futuro.md
├── apps/
│   └── tv/
│       ├── package.json
│       ├── vite.config.ts
│       ├── public/
│       ├── src/
│       │   ├── main.ts
│       │   ├── App.vue                 # se Vue passar nos testes
│       │   ├── components/
│       │   │   ├── HeaderClock.vue
│       │   │   ├── JarvisOrb.vue
│       │   │   ├── InfoCards.vue
│       │   │   ├── AppShelf.vue
│       │   │   └── FocusRing.vue
│       │   ├── screens/
│       │   │   ├── Home.vue
│       │   │   ├── AllApps.vue
│       │   │   ├── Preferences.vue
│       │   │   └── OfflineRecovery.vue
│       │   ├── themes/
│       │   ├── webos/
│       │   │   ├── capabilities.ts
│       │   │   ├── applicationManager.ts
│       │   │   ├── appDiscovery.ts
│       │   │   ├── lifecycle.ts
│       │   │   └── remoteInput.ts
│       │   ├── services/
│       │   │   ├── settings.ts
│       │   │   ├── updater.ts
│       │   │   └── performance.ts
│       │   └── assets/
│       ├── appinfo.json
│       └── index.html
├── packages/
│   └── tv-platform/                   # adaptadores mock/webOS
├── scripts/
│   ├── build-ipk.sh
│   ├── install-dev.sh
│   ├── validate-release.sh
│   └── restore-home.sh                # só após implementação compatível
├── .github/
│   └── workflows/
│       ├── check.yml
│       ├── preview.yml
│       └── release-ui.yml
└── CHANGELOG.md
```

A árvore é um **alvo de organização**, não implica que esses arquivos já existam. `restore-home.sh` não deve executar nada até haver método documentado para o firmware real.

---

## 6. Fases detalhadas de execução

### Fase 0 — Saúde da TV e viabilidade

**Objetivo:** identificar por que aplicativos encerram e determinar limites de memória e sistema.

**Tarefas**

- [ ] Coletar dados e reproduzir defeitos (seção 2).
- [ ] Medir tempo de Home/abertura de apps e estabilidade.
- [ ] Executar correções oficiais de baixo risco.
- [ ] Consultar documentação do **modelo + firmware**.
- [ ] Registrar recursos Luna permitidos e ferramenta de instalação suportada.

**Entregas:** `compatibilidade.md`, `baseline.md`, fotos de erros, decisão `GO/NO-GO`.

**Pronto quando:** modelo/firmware conhecidos; comportamento dos apps descrito; risco aceito sem root.

### Fase 1 — Auditoria da base open source

**Objetivo:** recuperar apenas o que for útil do FreeMyTvWebOS.

**Tarefas**

- [ ] Inspecionar código de `app/`, manifest `appinfo.json`, scripts e dependências.
- [ ] Examinar chamadas a `luna://com.webos.applicationManager`, variações de descoberta e permissões.
- [ ] Isolar utilitários de navegação remota, tratamento de eventos e tratamento de falhas.
- [ ] Eliminar do escopo: clima, tendências, geolocalização, TMDB, publicidade, telemetria e qualquer consulta externa não solicitada.
- [ ] Comparar base vanilla JS versus Vue empacotado.
- [ ] Revisar licenças MIT, logo e recursos de terceiros.

**Entregas:** `ADR-001-base-do-projeto.md`, lista de módulos aproveitáveis e inventário de dependências.

**Pronto quando:** opção A/B justificada por testes e direitos de uso conferidos.

### Fase 2 — Protótipo do visual aprovado (navegador)

**Tarefas**

- [ ] Criar 2 temas reproduzindo a imagem; **sem background com fotos**.
- [ ] Criar componentes Header, Orb, Cards, App Shelf e Focus.
- [ ] Usar dados simulados apenas nesta fase, claramente identificados.
- [ ] Criar layout responsivo, foco de controle, tela de apps, configurações e modo ECO.
- [ ] Registrar comparação lado a lado com a referência aprovada em capturas.
- [ ] Garantir que somente componentes intencionais causem animação contínua.

**Entregas:** demo local, screenshots dia/noite, tokens de design e navegação funcional no teclado.

**Pronto quando:** aparência validada; nenhum fundo fotográfico; apps sempre visíveis.

### Fase 3 — App webOS real sem root

**Tarefas**

- [ ] Criar `appinfo.json` com identificador próprio (exemplo: `org.blacktechnologies.jarvisos`, sujeito à validação com as regras de IDs LG).
- [ ] Empacotar e instalar o `.ipk` via **Developer Mode**, webOS CLI/Dev Manager.
- [ ] Medir abertura em TV real e diferenças da renderização desktop.
- [ ] Mapear teclas `ArrowUp/Down/Left/Right`, `Enter/OK`, `Back` e eventos do Magic Remote.
- [ ] Implementar `visibilitychange`, `webOSLaunch/webOSRelaunch` quando suportados.
- [ ] Salvar tema, ordem dos apps e nível de efeitos localmente.
- [ ] Exibir versão do app e build no painel Configurações.

**Entregas:** primeiro `.ipk` instalável, app próprio funcional em TV real.

**Pronto quando:** abre, navega, não congela e não altera a Home LG.

### Fase 4 — Aplicativos instalados, loja e configurações

**Tarefas**

- [ ] Criar `ApplicationService` com métodos `listAvailableApps`, `getAppStatus`, `launchApp` e adaptador `mock`.
- [ ] Validar, na TV, **qual API de enumeração de aplicativos é permitida** (a documentação oficial garante `launch` e `getAppLoadStatus`; `listLaunchPoints` deve ser testada no dispositivo e nas permissões reais).
- [ ] Em versões que bloquearem listagem: catálogo local + validação `getAppLoadStatus` + configuração manual; nenhum falso positivo.
- [ ] Mostrar apps efetivamente instalados; nomes e ícones vindos de dados locais/webOS quando disponíveis; fallback legível.
- [ ] Abrir Netflix, YouTube etc. por IDs resolvidos/validados, **não por IDs inventados**.
- [ ] Mostrar **LG Store** e **Configurações** somente via entrada real/lançável no firmware; fallback para instrução de abertura pela interface LG.
- [ ] Reordenar favoritos com controle; não instalar/desinstalar programas por conta própria.
- [ ] Tratamento claro de erro: indisponível, bloqueado, sem memória, permissão negada.
- [ ] Testar ida para app nativo e retorno, incluindo comportamento do Back e Home original.

**Entregas:** lista dinâmica ou fallback validado, links reais para apps/loja, testes de retorno.

**Pronto quando:** 100% dos apps exibidos abrem corretamente ou apresentam erro compreensível; nada interfere na atualização oficial LG.

### Fase 5 — Desempenho e estabilidade

**Ordem de otimização**

- [ ] Medir o gargalo antes de otimizar (CPU, frames, memória quando disponível, rede, bundle e cold start).
- [ ] Reduzir bundles, dependências, listeners, timers e renderizações reativas.
- [ ] Desabilitar `backdrop-filter`, sombras complexas e blur excessivo no perfil ECO.
- [ ] Usar SVG/CSS para o orbe; testar **Canvas 2D** apenas se o resultado for melhor.
- [ ] Limitar animações idle; pausá-las quando `document.hidden`.
- [ ] Não manter vídeo, WebSocket, streaming, câmeras ou fetch periódico ativos no MVP.
- [ ] Cachear ícones; renderizar listas longas sob demanda.
- [ ] Evitar polling constante de apps; consultar na abertura e em reentrada quando necessário.
- [ ] Medir impacto de alternar entre launcher e Netflix/YouTube.
- [ ] Investigar crashes com Web Inspector/Resource Monitor quando disponíveis.

**Metas de projeto — NÃO promessas para esta TV:**

| Indicador | Meta inicial para medir | Critério de segurança |
|---|---|---|
| Tempo até interação no launcher | tão rápido quanto a base; meta provisória **≤ 1,5 s** em abertura quente | sem regressão perceptível |
| Foco no controle | **≤ 150 ms** de resposta percebida | sem teclas perdidas |
| Animação | **30 fps sustentáveis no ECO**, buscando 60 quando suportado | sem aquecimento/travamento |
| Encerramento de apps nativos | **zero aumento** contra a linha de base | regressão ⇒ rollback |
| Memória de launcher | medir e minimizar em relação ao protótipo; sem valor absoluto inventado | sem crescimento contínuo em 1h |
| Dependência de rede para abrir Home | **nenhuma para fallback local** | offline utilizável |

**Testes obrigatórios:**

1. 20 ciclos de abrir/fechar launcher.
2. 10 aberturas de cada aplicativo prioritário.
3. Sessão de 60 minutos com navegação entre aplicativos e retorno ao launcher.
4. Internet desconectada; rede lenta; servidor de atualização fora do ar.
5. TV reiniciada a frio e retorno após modo de espera.
6. Comparar tempo, memória (se disponível), travamentos e taxa de crashes **antes/depois**; não usar números promocionais de terceiros como resultado medido.

**Entregas:** relatório `resultados-mvp.md`, perfil ECO ajustado, lista de problemas reais.

**Pronto quando:** estabilidade igual ou superior ao webOS original nas rotinas testadas; se não cumprir, corrigir ou não implantar como Home.

### Fase 6 — Atualizações visuais pelo GitHub (sem reinstalação frequente)

**Fluxo proposto**

```text
Push / Pull Request
   → lint + testes + build
   → prévia visual + checagem de bundle
   → aprovação humana
   → tag de versão/release
   → artefatos versionados e manifesto
   → hospedagem HTTPS
   → app da TV detecta release
   → baixa e valida / alterna a versão
   → health check → confirma ou reverte
```

**Implementação**

- [ ] Repositório GitHub e branch `main` protegida; PRs para mudanças visuais.
- [ ] CI: typecheck, lint, testes, visual snapshots, validação de `appinfo`, análise de tamanho e dependências.
- [ ] Publicação em host HTTPS escolhido (**nenhum Mini PC necessário agora**; rede apenas para baixar novas versões).
- [ ] Manifesto de release `channel`, `version`, `minShellVersion`, `assetUrl`, `sha256`, `signature` opcional/planejada, `publishedAt`.
- [ ] Identificar o `shell` local e a versão atual; nunca executar código remoto de origem arbitrária.
- [ ] Para UI hospedada, garantir que **APIs Luna ainda funcionem**. Se não, usar atualização apenas de tema/configuração e rebuild `.ipk` para mudanças de lógica.
- [ ] Validar checksum e integridade/assinatura conforme arquitetura; hospedar apenas builds aprovados e imutáveis.
- [ ] Canais `stable` e `preview`; inicialmente TV aponta apenas a `stable`.
- [ ] Atualizar somente com a interface ociosa, sem interromper um app em execução.
- [ ] Reverter à última versão funcional se houver falha de carregamento, incompatibilidade ou crash.
- [ ] Limitar consultas de atualização (por exemplo, ao abrir launcher e no máximo algumas vezes/dia).
- [ ] Documentar processo de release e reinstalação somente quando for inevitável.

**Exemplo de manifesto de publicação (contrato ilustrativo):**

```json
{
  "channel": "stable",
  "version": "0.1.0",
  "minShellVersion": "0.1.0",
  "assetUrl": "https://seu-host-estatico.example/releases/0.1.0/index.html",
  "sha256": "<SHA-256 calculado pelo CI>",
  "publishedAt": "2026-11-30T00:00:00Z"
}
```

> **Importante:** GitHub **não autoriza a TV a modificar o sistema**. Ele gerencia código e releases. Alterações de permissões, appinfo, serviços locais e ganchos da Home podem exigir outro `.ipk` ou procedimento específico.

**Entregas:** release versionada, canal stable, procedimento de rollback e registro de atualização na TV.

**Pronto quando:** mudar CSS/posição do card e entregar atualização sem reinstalar o `.ipk`, **na variante de arquitetura validada**; offline ainda mostra launcher/fallback.

### Fase 7 — Substituir Home e controlar botão Home (OPCIONAL e CONDICIONAL)

**ATENÇÃO:** esta fase **não pode ser prometida** antes do modelo/firmware e suporte a root. O aplicativo sem root **não assume oficialmente o botão Home**.

**Gates obrigatórios:**

- [ ] TV está estável antes da modificação.
- [ ] Modelo, webOS e firmware confirmados.
- [ ] Método de root legítimo e compatível documentado (sem extrapolar de outras versões).
- [ ] Método de redirecionar o botão Home **comprovado no mesmo firmware**.
- [ ] Plano de backup/recuperação e teste de retorno à Home LG sem desinstalação inesperada.
- [ ] Consequências de firmware update, garantia e segurança avaliadas.
- [ ] Consentimento explícito do proprietário para a intervenção de maior risco.

**Referência de pesquisa:** `webosbrew/home-chooser`, que documenta seleção reversível de Home em TVs **já rooteadas**, além de launchers como `MinerBlox/TVLauncher`; compatibilidade precisa ser provada no aparelho específico.

**Sequência segura, se possível:**

1. Criar backup recuperável das configurações alteradas e registrar caminho de volta.
2. Habilitar a intervenção apenas após teste do app como launcher alternativo.
3. Testar 50 acionamentos de Home entre vários apps e após reinicializações.
4. Verificar loja, atualizações de apps, Netflix/DRM, volume, configurações e entradas.
5. Desabilitar a troca da Home **antes** de remover o app ou alterar componentes usados pelo hook.
6. Registrar como restaurar Home LG se o app estiver quebrado ou removido.

**Fallback se não houver compatibilidade/root seguro:**

- Manter launcher como app normal e atribuir **Quick Access** a tecla numérica, quando disponível.
- Não executar hooks instáveis de Home, nem mexer no firmware.
- Considerar este requisito **pendente**, não “concluído”.

**Pronto quando:** Home abre Jarvis OS de forma consistente **e** o retorno à Home LG foi testado e documentado. Caso contrário, não implantar esse recurso.

### Fase 8 — Preparação para Jarvis residencial (SEM implementar agora)

- [ ] Criar interface `AssistantProvider` com implementação `DisabledProvider`.
- [ ] Reservar contrato de eventos futuros (`assistant:connected`, `assistant:state`, `assistant:notification`) sem tráfego agora.
- [ ] Preparar rota/configuração para endereço local do servidor, sem endpoint obrigatório.
- [ ] Definir autenticação e pareamento futuro; **nunca** token de IA embutido na TV.
- [ ] Manter cartões Casa Inteligente/Câmeras com estados honestos `não configurado` até integração autorizada.
- [ ] Garantir que o orbe não dependa de IA para animar em `idle`.

**Pronto quando:** o launcher funciona 100% independente de qualquer servidor Jarvis.

---

## 7. Componentes e comportamentos detalhados

| Componente | Responsabilidade | Estado sem integração Jarvis |
|---|---|---|
| HeaderClock | data/hora locais, status básico de rede | funcional |
| BrandBar | título JARVIS OS e comandos visuais | funcional |
| Greeting | saudação automática por horário | funcional |
| JarvisOrb | animação otimizada e modos ECO/BALANCED | funcional, sem microfone |
| InfoCard/Home | configuração de casa | mostrar “Configurar futuramente” |
| InfoCard/Continue | retornar ao último app usado, **se observável** | fallback “Abrir aplicativo” sem inventar progresso |
| InfoCard/Cameras | acesso a integração futura | “Câmeras não configuradas” |
| AppShelf | favoritos visíveis, navegação e lançamento | funcional |
| AllApps | catálogo de apps instalados/suportados | funcional ou fallback |
| LGStoreAction | abrir loja oficial via API quando permitido | fallback para Home LG |
| SettingsAction | preferências Jarvis e caminho para config LG | funcional/fallback |
| Updater | verificar versão stable, aplicar/rollback | funcional se hospedagem validada |
| Diagnostics | build, versão, último erro, relatório local | funcional, sem telemetria externa |

### 7.1 Contrato interno de apps (TypeScript ilustrativo)

```ts
export type LauncherApp = {
  id: string;             // ID real confirmado no dispositivo
  name: string;
  iconUrl?: string;
  installed: boolean;
  isFavorite: boolean;
  canLaunch: boolean;
};

export interface TvAppManager {
  listAvailableApps(): Promise<LauncherApp[]>;
  isInstalled(appId: string): Promise<boolean>;
  launch(appId: string): Promise<{ ok: boolean; reason?: string }>;
}
```

**Regras:** tratamento de timeout, validação de ID, sem expor comandos privilegiados, logs locais sem dados sensíveis e adaptadores `MockAppManager` / `WebOsAppManager`.

### 7.2 Critérios de implementação de ícones

- Preferir imagem fornecida pelo webOS quando disponível.
- Manter logos de marcas originais apenas para identificação de apps; verificar licença/uso antes de distribuição pública.
- Se faltante, usar fallback com inicial/nome e fundo neutro, sem impedir navegação.
- Carregar thumbnails sob demanda; sem imagens remotas obrigatórias para abrir launcher.

---

## 8. Instalação e teste inicial — somente após Fase 0

### 8.1 Preparar ferramentas (computador na mesma rede para desenvolvimento)

- Node.js LTS compatível, Git e VS Code.
- webOS TV CLI ou webOS Studio/Dev Manager, conforme suporte atual da LG.
- Conta **LG Developer** e aplicativo Developer Mode na TV.
- IP local da TV, pareamento autorizado e chave SSH temporária (quando exigido pelas ferramentas).

### 8.2 Comandos de referência

```bash
# Comandos ilustrativos: conferir flags na versão instalada do webOS CLI
npm run build
# Preparar pasta com index.html e appinfo.json conforme layout do projeto
# ares-package <diretorio-empacotavel> -o <destino>
# ares-install --device <nome-da-tv> <pacote.ipk>
# ares-launch --device <nome-da-tv> <app-id>
# ares-inspect --device <nome-da-tv> --app <app-id>
```

**Não executar comandos de root ou alterar a Home nesta fase.** Testar com instalação de app normal. Documentar de onde cada comando veio e validar opções reais (`ares-* --help`).

### 8.3 Permanência do aplicativo

Apps instalados exclusivamente via **Developer Mode** podem deixar de funcionar/ser removidos ao expirar a sessão de desenvolvimento, conforme regras da LG. **Não apresentar isso como instalação permanente.** A solução definitiva precisa de método de distribuição compatível: via canal oficial quando possível, homebrew em ambiente suportado, ou rotina de manutenção explicitamente aceita. A distribuição oficial **não garante** autorização para trocar o Home padrão.

---

## 9. Segurança, privacidade e atualização de firmware

- Repositório GitHub pode ser privado; builds públicos no host não devem conter informações privadas.
- Deployment GitHub Actions usa secrets no CI e permissões mínimas; token **nunca** fica no front-end.
- TV acessa assets com HTTPS válido. Se depender de DNS ou internet, falhas devem acionar fallback local.
- Isolar qualquer componente root do aplicativo de interface; não expor endpoint de comando arbitrário.
- Validar inputs, URLs e nomes; evitar injeção de HTML de metadados de aplicativos.
- Logs armazenam timestamps, IDs técnicos e erros; não enviar navegação do usuário sem opt-in.
- Não configurar atualização **automática de firmware** antes da fase de substituição de Home sem revisão de compatibilidade; manter plano para atualizações de segurança. Isso não significa desativá-las indefinidamente.
- Definir rollback e versão de emergência para mudanças que possam afetar Home.

---

## 10. Plano de testes de aceitação

### 10.1 Visual

- [ ] Tela igual à **referência aprovada** em composição e identidade visual.
- [ ] Fundo branco no dia, preto à noite, sem imagens.
- [ ] Orbe central roxo e dourado, animado sem engasgos.
- [ ] Apps aparecem na área inferior mesmo sem internet.
- [ ] Foco pelo controle remoto é sempre visível.
- [ ] Nenhum texto em inglês desnecessário; relógio/data reais e pt-BR.

### 10.2 Funcionalidade

- [ ] Apps reais abrem; erros mostram mensagem apropriada.
- [ ] Netflix, YouTube e Prime Video não têm aumento de crash após launcher.
- [ ] LG Store acessível por atalho validado ou por fallback documentado.
- [ ] Instalação e atualização de apps continuam sob controle do webOS.
- [ ] Busca de apps e reordenação da fileira funcionam.
- [ ] Voltar/OK/setas/Magic Remote tratados sem laços de navegação.

### 10.3 Atualização e recuperação

- [ ] UI recebe nova versão stable sem novo `.ipk` **quando modo hospedado suportado**.
- [ ] Offline mostra última versão válida ou UI de recuperação local.
- [ ] Release inválida gera rollback.
- [ ] Alteração no GitHub não causa atualização automática até passar no CI e aprovação.
- [ ] Versões `.ipk`/hooks têm instalação e reversão separadas.

### 10.4 Home padrão (somente se compatível)

- [ ] Home sempre volta para Jarvis OS; funciona após reboot.
- [ ] Loja, serviços oficiais e apps continuam funcionando.
- [ ] Método de restaurar Home LG foi exercitado.
- [ ] Desinstalar o launcher não deixa Home em estado quebrado.

### 10.5 Desempenho

- [ ] Relatório antes/depois com medições repetidas, não estimativas.
- [ ] Não piora encerramento de apps, tempo de abertura ou responsividade.
- [ ] Sem vazamento de memória observável nas sessões de 60 min.
- [ ] Modo ECO desativa efeitos custosos e mantém a estética aprovada.

---

## 11. Critérios de GO/NO-GO e rollback

**GO para uso diário como app alternativo:** app estável, rápido, abrindo os principais apps e com fallback local.

**NO-GO para instalar como Home padrão:** ausência de root comprovado, método incompatível, TV com falhas de memória recorrentes, falta de rollback ou incompatibilidade com loja/streaming.

**Rollback de UI:** selecionar build `stable` anterior, restaurar o cache local válido, reiniciar app.

**Rollback de `.ipk`:** desinstalar app de teste/reinstalar última build íntegra, respeitando persistência de preferências.

**Rollback de Home/root:** seguir **procedimento escrito e testado para modelo/firmware exato**; se não houver procedimento, não instalar hook. A Home original deve permanecer disponível.

**Plano de emergência:** se serviços essenciais LG falharem, voltar à Home e instalação oficiais; não recomendar reset de fábrica sem backup/consentimento.

---

## 12. Prioridades no GitHub / planejamento de issues

| Ordem | Issue / trabalho | Tipo | Dependência |
|---|---|---|---|
| P0 | Inventário e saúde da TV | diagnóstico | nenhuma |
| P0 | Medições baseline e apps que fecham | diagnóstico | inventário |
| P0 | Auditoria FreeMyTvWebOS e APIs Luna | pesquisa | modelo + baseline |
| P1 | Layout exato aprovado e temas | frontend | auditoria |
| P1 | Orbe CSS/SVG + modo ECO | performance/UI | layout |
| P1 | Navegação D-pad e Magic Remote | frontend | app base |
| P1 | App discovery com permissões/fallback | integração | app base |
| P1 | Abrir apps, LG Store e configurações | integração | discovery |
| P1 | Build `.ipk` e teste em TV | release | UI + integração |
| P1 | Benchmark e regressão contra baseline | QA | teste na TV |
| P2 | Hosted assets + GitHub Actions + rollback | CI/CD | MVP estável |
| P3 | Home Replacement (condicional) | intervenção de risco | gates de compatibilidade |
| P4 | Conector Jarvis residencial | futuro | fora do MVP |

**Definition of Done de cada issue:** código revisado; evidência de funcionamento no simulador ou TV real conforme requisito; testes; atualização da documentação; resultado de performance quando tocar renderização; caminho de rollback se tocar integração ou startup.

### Milestones

- **M0 — Diagnóstico concluído:** problema de lentidão caracterizado.
- **M1 — Visual aprovado navegável:** telas dia/noite e controle remoto mock.
- **M2 — Launcher `.ipk` sem root:** abre apps reais e preserva LG.
- **M3 — Release estável:** benchmarks e teste prolongado aprovados.
- **M4 — Atualizações remotas:** UI versionada e rollback funcionando.
- **M5 — Home como padrão:** somente se a compatibilidade e a recuperação forem comprovadas.
- **M6 — Jarvis residencial:** projeto futuro, não começar agora.

---

## 13. Escopo explicitamente FORA do primeiro lançamento

- IA local ou na nuvem, reconhecimento de voz, microfone ativo.
- Monitoramento de câmeras ou Home Assistant em tempo real.
- Gravação de áudio/vídeo, automações domésticas.
- Telemetria externa, anúncios, recomendação de conteúdo, clima, rankings de filmes.
- Alterar kernels, drivers, firmware, partições ou aplicar root às cegas.
- Desinstalar serviços LG para suposta “limpeza de RAM”.
- Garantia de FPS, redução de RAM, correção de crashes ou redirecionamento do botão Home sem medir e validar.

---

## 14. Fontes técnicas verificadas

1. **Visual aprovado pelo usuário** — Biblioteca `/Jarvis OS/Jarvis OS - visual aprovado.jpg`, e `/Jarvis OS/Jarvis OS - especificacao visual.md`.
2. **FreeMyTvWebOS** — https://github.com/danielthejoker18/FreeMyTvWebOS  
   Base open source (MIT), `.ipk` sem root, navegação e integração de apps; sua Home original permanece intacta; o autor recomenda atalho numérico quando não há substituição de Home.
3. **LG Developer — Web App Types (Packaged x Hosted)** — https://webostv.developer.lge.com/develop/getting-started/web-app-types  
   Hosted permite atualização do conteúdo remoto, mas depende da conexão e deve ser validado junto às APIs da TV.
4. **LG Developer — Application Manager** — https://webostv.developer.lge.com/develop/references/application-manager  
   Documenta `launch` e `getAppLoadStatus`, erros de memória/segurança e limites de execução.
5. **LG Developer — Developer Workflow** — https://webostv.developer.lge.com/develop/getting-started/developer-workflow  
   CLI, simulador, teste em TV real, Web Inspector e Resource Monitor.
6. **LG Support — Memory Shortage Error / App won’t run** — https://www.lg.com/us/support/help-library/lg-tv-memory-shortage-error-app-wont-run--20154522128317  
   Orientações para Quick Start+ e power cycle em problemas de memória.
7. **Home Chooser (webosbrew)** — https://github.com/webosbrew/home-chooser  
   Projeto para TV com root que redireciona Home; compatibilidade precisa ser verificada e não substitui o diagnóstico.
8. **TVLauncher (pesquisa complementar)** — https://github.com/MinerBlox/TVLauncher  
   Referência de launcher/variantes de Home, não garantia de funcionamento no aparelho.

---

## 15. Primeiras tarefas práticas — iniciar por aqui

1. **Não instalar root.** Verificar modelo + versão do webOS/firmware e registrar a mensagem dos apps que fecham.
2. Medir baseline e testar Quick Start+ OFF + desligamento completo conforme LG.
3. Criar repositório próprio `Jarvis_OS_LG`, com esta especificação e a **imagem aprovada**.
4. Auditar FreeMyTvWebOS (principalmente `appinfo`, adaptadores Luna, descoberta de apps, D-pad e build).
5. Criar mock com **layout idêntico ao aprovado** e animação otimizada.
6. Instalar como **app de teste** e validar abertura real dos aplicativos no webOS.
7. Medir em TV real e corrigir regressões antes de qualquer intervenção no botão Home.
8. Implantar pipeline de atualização visual e fallback offline.
9. **Só então** avaliar Home Replacement compatível com a TV e plano de recuperação.

### Resultado esperado do MVP

**Um Jarvis OS bonito, leve e estável, rodando na própria TV LG, com aplicativos visíveis e acessíveis, sem IA por enquanto, sem HDMI, sem alterar o firmware, e pronto para receber atualizações de interface pelo GitHub.**

**O botão Home como Home padrão é um requisito final condicionado à compatibilidade real; não faz parte do sucesso obrigatório do MVP sem root.**
