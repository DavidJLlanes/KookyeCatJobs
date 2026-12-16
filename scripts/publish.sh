#!/usr/bin/env bash
# Genera dist/ (web + datos) y lo sincroniza con el webroot. No recoge ofertas nuevas.
# Uso: scripts/publish.sh        (WEB_ROOT opcional; por defecto /var/www/djl.com.es/jobs)
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_ROOT="${WEB_ROOT:-/var/www/djl.com.es/jobs}"

command -v rsync >/dev/null || { echo "Falta rsync (apt install rsync)" >&2; exit 1; }

cd "$APP_DIR"
node src/cli/index.js build

[ -f dist/index.html ] || { echo "dist/index.html no existe: abortando" >&2; exit 1; }
mkdir -p "$WEB_ROOT"
rsync -a --delete dist/ "$WEB_ROOT/"
echo "Publicado en $WEB_ROOT"
