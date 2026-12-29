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

# Quality gate completo do Frontend (Biome + TypeScript strict + Vitest + Vite production build)
fe-check:
    cd frontend && pnpm run lint
    cd frontend && pnpm run typecheck
    cd frontend && pnpm run test
    cd frontend && pnpm run build

# Pina todas as GitHub Actions por SHA real de 40 chars e audita com zizmor --pedantic
sec-workflows:
    ./scripts/pin-actions.py
    uvx zizmor --pedantic .github/workflows/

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

# Constroi as imagens OCI rootless e valida a sintaxe real do Nginx em modo ReadOnly
container-build: validate
    podman build --format oci -f backend/Containerfile -t localhost/astrolabe-api:local .
    podman build --format oci -f frontend/Containerfile -t localhost/astrolabe-ui:local .
    podman run --rm --read-only \
      --tmpfs /tmp:rw,noexec,nosuid,mode=1777 \
      --tmpfs /var/cache/nginx:rw,noexec,nosuid,mode=1777 \
      --tmpfs /var/run:rw,noexec,nosuid,mode=1777 \
      --add-host astrolabe-api:127.0.0.1 \
      localhost/astrolabe-ui:local nginx -t

# Instala e inicia os Quadlets rootless na rede vanguard-net (Fedora 45)
quadlet-up: container-build
    #!/usr/bin/env bash
    set -euo pipefail
    loginctl enable-linger "${USER}" || true
    podman network exists vanguard-net || podman network create vanguard-net
    mkdir -p "${HOME}/.config/containers/systemd"
    cp deploy/quadlets/astrolabe-api.container "${HOME}/.config/containers/systemd/"
    cp deploy/quadlets/astrolabe-ui.container "${HOME}/.config/containers/systemd/"
    /usr/libexec/podman/quadlet --dryrun --user >/dev/null
    systemctl --user daemon-reload
    systemctl --user restart astrolabe-api.service astrolabe-ui.service
    systemctl --user --no-pager status astrolabe-api.service astrolabe-ui.service

# Para e remove os Quadlets locais do Astrolabe (rollback limpo)
quadlet-down:
    #!/usr/bin/env bash
    set -euo pipefail
    systemctl --user stop astrolabe-ui.service astrolabe-api.service || true
    rm -f "${HOME}/.config/containers/systemd/astrolabe-ui.container" \
          "${HOME}/.config/containers/systemd/astrolabe-api.container"
    systemctl --user daemon-reload

# Constroi a imagem OCI rootless do Edge Gateway vanguard-ingress e valida nginx -t em modo ReadOnly
ingress-build:
    podman build --format oci -f deploy/ingress/Containerfile -t localhost/vanguard-ingress:local deploy/ingress
    podman run --rm --read-only \
      --tmpfs /tmp:rw,noexec,nosuid,mode=1777 \
      --tmpfs /var/cache/nginx:rw,noexec,nosuid,mode=1777 \
      --tmpfs /var/run:rw,noexec,nosuid,mode=1777 \
      --add-host astrolabe-ui:127.0.0.1 \
      localhost/vanguard-ingress:local nginx -e /dev/stderr -t

# Instala e inicia o Quadlet rootless do vanguard-ingress na rede vanguard-net (porta 127.0.0.1:8080)
ingress-up: ingress-build
    #!/usr/bin/env bash
    set -euo pipefail
    loginctl enable-linger "${USER}" || true
    podman network exists vanguard-net || podman network create vanguard-net
    mkdir -p "${HOME}/.config/containers/systemd"
    cp deploy/ingress/vanguard-ingress.container "${HOME}/.config/containers/systemd/"
    /usr/libexec/podman/quadlet --dryrun --user >/dev/null
    systemctl --user daemon-reload
    systemctl --user restart vanguard-ingress.service
    systemctl --user --no-pager status vanguard-ingress.service

# Para e remove o Quadlet local do vanguard-ingress (rollback limpo)
ingress-down:
    #!/usr/bin/env bash
    set -euo pipefail
    systemctl --user stop vanguard-ingress.service || true
    rm -f "${HOME}/.config/containers/systemd/vanguard-ingress.container"
    systemctl --user daemon-reload

# Barreira completa antes de commits (Backend + Contrato + Frontend + Workflows SecOps)
gate: py-check validate fe-check sec-workflows
