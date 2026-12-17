#!/usr/bin/env bash
# Regenera los PNG de web/icons/ desde los SVG (requiere rsvg-convert: apt install librsvg2-bin).
# Los PNG van al repo: el VPS no necesita esta herramienta.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../web/icons"
rsvg-convert -w 192 -h 192 icon.svg -o icon-192.png
rsvg-convert -w 512 -h 512 icon.svg -o icon-512.png
rsvg-convert -w 512 -h 512 icon-maskable.svg -o icon-maskable-512.png
rsvg-convert -w 180 -h 180 icon-maskable.svg -o apple-touch-icon.png
echo "Iconos generados en web/icons/"
