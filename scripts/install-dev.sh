#!/usr/bin/env bash
# Instala o .ipk na TV em MODO DESENVOLVEDOR (sem root) e abre o app.
#
# Pré-requisitos (uma vez — ver docs/testes/roteiro-tv.md):
#   1. App "Developer Mode" instalado na TV, Dev Mode Status = ON.
#   2. TV registrada no webOS CLI:  npx -p @webos-tools/cli ares-setup-device
#      (use o IP e a passphrase exibidos no Developer Mode; desligue o
#       Key Server depois do pareamento).
#
# Uso: scripts/install-dev.sh <nome-do-device> [caminho.ipk]
#
# Este script NÃO faz root, NÃO altera a Home da LG e NÃO executa nada além de
# ares-install / ares-launch. Instalação via Developer Mode expira junto com a
# sessão de desenvolvimento (plano §8.3) — não é instalação permanente.
set -euo pipefail

DEVICE="${1:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IPK="${2:-$(ls "$ROOT"/build/*.ipk 2>/dev/null | head -n 1)}"
CLI_VERSION="3.2.6"

if [[ -z "$DEVICE" ]]; then
  echo "uso: $0 <nome-do-device> [caminho.ipk]" >&2
  echo "dispositivos registrados:" >&2
  npx --yes -p "@webos-tools/cli@${CLI_VERSION}" ares-setup-device --list >&2 || true
  exit 2
fi
if [[ -z "$IPK" || ! -f "$IPK" ]]; then
  echo "nenhum .ipk encontrado. Rode: (cd apps/tv && npm run ipk)" >&2
  exit 1
fi

node "$ROOT/scripts/validate-release.mjs" "$IPK"

APP_ID="$(basename "$IPK" | sed -E 's/_[0-9]+\.[0-9]+\.[0-9]+_all\.ipk$//')"
echo "Instalando $IPK em '$DEVICE' (app $APP_ID)…"
npx --yes -p "@webos-tools/cli@${CLI_VERSION}" ares-install --device "$DEVICE" "$IPK"
npx --yes -p "@webos-tools/cli@${CLI_VERSION}" ares-launch --device "$DEVICE" "$APP_ID"
echo "Pronto. Para inspecionar: npx -p @webos-tools/cli@${CLI_VERSION} ares-inspect --device \"$DEVICE\" --app \"$APP_ID\" --open"
