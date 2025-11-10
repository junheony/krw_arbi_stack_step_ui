#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f ./scripts/.env ] && source ./scripts/.env
export PIPELINE_YAML="./config/pipeline.yaml"
export SETTINGS_YAML="./config/settings.yaml"
UVICORN_PORT="${PORT:-8000}"
uvicorn backend.app:app --host 0.0.0.0 --port "${UVICORN_PORT}"
