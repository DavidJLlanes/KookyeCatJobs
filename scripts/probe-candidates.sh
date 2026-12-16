#!/usr/bin/env bash
# Sondea las URLs candidatas de docs/candidatas-leon.md con `npm run check`.
# Uso: ./scripts/probe-candidates.sh [fichero-con-urls]
# Sin argumentos, usa las URLs vistas en docs/candidatas-leon.md.
set -u
cd "$(dirname "$0")/.."

if [ $# -ge 1 ]; then
  urls=$(grep -E '^https?://' "$1")
else
  urls=$(grep -oE 'https?://[^ |)`]+' docs/candidatas-leon.md | grep -v -E 'indeed|linkedin|infojobs|jooble|adzuna|empresa\.es' | sort -u)
fi

for url in $urls; do
  echo "=================================================="
  npm run --silent check -- "$url" || echo "(sin respuesta útil)"
done
