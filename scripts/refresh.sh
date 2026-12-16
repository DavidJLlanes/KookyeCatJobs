#!/usr/bin/env bash
# Ciclo completo para cron: recoger ofertas de las fuentes y publicar.
# Si la recogida falla del todo, NO se publica (la web conserva los datos anteriores).
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
mkdir -p var/log

node src/cli/index.js run
"$APP_DIR/scripts/publish.sh"
