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

# Sobe a interface 2D/3D localmente em 127.0.0.1:5173
dev-ui:
    cd frontend && pnpm run dev

# Barreira completa antes de commits (Backend + Contrato + Frontend)
gate: py-check validate fe-check
