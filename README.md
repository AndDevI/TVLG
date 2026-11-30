# Jarvis OS — launcher para TV LG webOS

Launcher leve, roxo e dourado, que roda **direto na TV LG** como app comum: **sem root, sem HDMI, sem computador ligado**, e sem alterar firmware, loja ou a Home da LG.

Especificação completa: [`Jarvis_OS_PLANO_DETALHADO.md`](Jarvis_OS_PLANO_DETALHADO.md).

| Dia | Noite |
|---|---|
| ![Home de dia](docs/design/prototipo/home-dia-1080p.png) | ![Home à noite](docs/design/prototipo/home-noite-1080p.png) |

> As capturas são do protótipo no navegador com **dados simulados** (selo no canto inferior direito). Na TV, os apps e ícones vêm do próprio webOS.

## Situação

| Fase do plano | Estado |
|---|---|
| 0 — Saúde da TV e viabilidade | ⏳ **com o proprietário**: preencher [`docs/compatibilidade/TEMPLATE.md`](docs/compatibilidade/TEMPLATE.md) e [`docs/performance/baseline.md`](docs/performance/baseline.md) |
| 1 — Auditoria FreeMyTvWebOS | ✅ [ADR-001](docs/adr/ADR-001-base-do-projeto.md) — app próprio, aproveitando aprendizados |
| 2 — Protótipo do visual | ✅ no navegador · ⚠️ falta comparar com a imagem aprovada (não estava disponível) |
| 3 — App webOS sem root | 🟡 `.ipk` gerado e validado · **não instalado em TV ainda** |
| 4 — Apps, loja, configurações | 🟡 código + testes com Luna simulada · **IDs e APIs a confirmar na TV** |
| 5 — Desempenho | 🟡 instrumentação pronta (tempo até interativo, FPS, inatividade) · medição na TV pendente |
| 6 — Atualização via GitHub | 🟡 CI de verificação pronta · hospedagem/atualização remota **não iniciada** (P2, após MVP estável) |
| 7 — Botão Home | ⛔ condicional — não iniciar antes dos gates |
| 8 — Jarvis residencial | ✅ só a interface (`DisabledProvider`), sem tráfego |

## Uso

Requer Node.js ≥ 22.12.

```bash
cd apps/tv
npm ci
npm run dev        # protótipo no navegador (setas, Enter, Esc = Voltar)
npm run check      # typecheck → lint Chromium 38 → testes → build ES5 → .ipk → validação
```

O pacote sai em `build/org.blacktechnologies.jarvisos_<versão>_all.ipk`. Para instalar na TV em modo desenvolvedor: [`docs/testes/roteiro-tv.md`](docs/testes/roteiro-tv.md) e `scripts/install-dev.sh <device>`.

## Estrutura

```text
apps/tv/
  build/            plugins de build: ES5 (webos-legacy) e tema (themeify)
  public/           appinfo.json + ícones (gerados por scripts/gen-icons.mjs)
  src/core/         DOM seguro, teclas, navegação espacial, relógio, escala
  src/webos/        ponte Luna, descoberta e lançamento de apps, catálogo, mock
  src/services/     preferências, favoritos, diagnóstico local, desempenho
  src/ui/           cabeçalho, orbe, cartões, tiles, telas
  src/assistant/    ponto de extensão do Jarvis (desativado)
  test/             62 testes (Vitest + jsdom)
scripts/            build-ipk, validate-release, compat-lint, gen-icons, install-dev
docs/               ADRs, compatibilidade, desempenho, testes, design, segurança, rollback
```

## Decisões que importam

- **Piso de compatibilidade = webOS 3.x (Chromium 38)**, porque o modelo da TV ainda é desconhecido. Saída em ES5, sem CSS variables em runtime e sem Vue. Ver [ADR-002](docs/adr/ADR-002-alvo-de-runtime.md).
- **Zero rede externa** no MVP. A Home abre offline.
- **Nada de dados falsos:** cartões "não configurados", lista de apps marcada "não verificada" quando a TV não confirma a instalação, selo "Dados simulados" fora da TV.
- Segurança e rollback: [`docs/seguranca.md`](docs/seguranca.md) · [`docs/rollback.md`](docs/rollback.md).

Licença: MIT. Créditos: [`LICENSES/THIRD_PARTY.md`](LICENSES/THIRD_PARTY.md).
