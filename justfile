set shell := ["bash", "-euo", "pipefail", "-c"]

default:
    @just --list

# Sincroniza o ambiente Python moderno via uv
py-sync:
    cd backend && uv sync

# Quality gate completo do Control Plane Python (ruff + ty + pytest)
py-check:
    cd backend && uv run ruff check .
    cd backend && uv run ruff format --check .
    cd backend && uvx ty check
    cd backend && uv run pytest -v

# Valida topology/services.yaml + docs/*.md e exporta snapshot sanitizado + JSON Schema
validate:
    cd backend && uv run astrolabe-export

# Quality gate completo do Frontend (Biome + TypeScript strict + Vite production build)
fe-check:
    cd frontend && pnpm run lint
    cd frontend && pnpm run typecheck
    cd frontend && pnpm run build

# Sobe o Control Plane localmente em 127.0.0.1:8081 (hot-reload)
dev-api:
    cd backend && uv run uvicorn astrolabe_api.main:app --host 127.0.0.1 --port 8081 --reload

# Sobe apenas a interface 2D/3D em modo estatico (zero erros de proxy sem backend)
dev-ui:
    cd frontend && VITE_DATA_MODE=static pnpm run dev

# Sobe Control Plane Python (:8081) + Interface 2D/3D (:5173) juntos em modo Live
dev:
    #!/usr/bin/env bash
    set -euo pipefail
    (cd backend && uv run uvicorn astrolabe_api.main:app --host 127.0.0.1 --port 8081 --reload) &
    API_PID=$!
    trap 'kill "${API_PID}" 2>/dev/null || true; wait "${API_PID}" 2>/dev/null || true' EXIT INT TERM
    for _ in $(seq 1 30); do
      if curl -fsS http://127.0.0.1:8081/healthz >/dev/null 2>&1; then
        break
      fi
      sleep 0.25
    done
    cd frontend && VITE_DATA_MODE=auto pnpm run dev

# Barreira completa antes de commits (Backend + Contrato + Frontend)
gate: py-check validate fe-check
