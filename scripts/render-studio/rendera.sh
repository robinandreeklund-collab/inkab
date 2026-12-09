#!/usr/bin/env bash
# Renderar alla maskiner i biblioteket i INKAB:s renderingsstudio.
#
#   scripts/render-studio/rendera.sh [fler flaggor till studio.py]
#
# Exempel:
#   scripts/render-studio/rendera.sh --only rullbana,lattpress --samples 32
#   scripts/render-studio/rendera.sh --scale-true --transparent
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="${RENDER_OUT:-out/render-studio}"
BLENDER="${BLENDER:-blender}"

node scripts/render-studio/prepare.mjs "$OUT"
"$BLENDER" -b -P scripts/render-studio/studio.py -- \
  --manifest "$OUT/manifest.json" --out "$OUT/bilder" "$@"
if python3 -c "import PIL" 2>/dev/null; then
  python3 scripts/render-studio/kontaktark.py "$OUT"
fi
