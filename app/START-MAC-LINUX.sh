#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Bitte Node.js 20 oder neuer installieren."
  exit 1
fi
exec node tools/serve.mjs
