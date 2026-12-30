# AGENTS.md — ASTROLABE Engineering Contract

## Visao Geral
- Repositorio: `jdanilocorrea/astrolabe` (Astrolabe // DevSecOps & AIOps Topology Matrix)
- Modos de operacao:
  - `static`: GitHub Pages (`[https://jdanilocorrea.github.io/astrolabe/](https://jdanilocorrea.github.io/astrolabe/)`) com snapshot sanitizado (`VITE_DATA_MODE=static`).
  - `live`: Control Plane FastAPI + UI Nginx rootless via Podman Quadlets na rede `vanguard-net` (`127.0.0.1:3080` e `127.0.0.1:8081`).

## Mapa Real do Repositorio (Manter Estavel)
- `backend/src/astrolabe_api/` (layout plano — NAO dividir em subpacotes sem necessidade real):
  - `__init__.py`: definicao do pacote
  - `config.py`: configuracoes e variaveis de ambiente
  - `schemas.py`: contratos Pydantic v2 e serializacao publica sem `probe_url`
  - `loader.py`: leitura de `topology/services.yaml` e validacao de `docs/*.md`
  - `collector.py`: sondas HTTP Live Ops e consultas PromQL (`vanguard-vm`)
  - `cli.py`: entrypoint `astrolabe-export` (sincroniza schema, snapshot e `public/docs/`)
  - `main.py`: aplicacao FastAPI e rotas HTTP
- `backend/tests/`: `test_schemas.py`, `test_collector.py`, `test_api.py`
- `frontend/src/`:
  - `App.tsx`, `main.tsx`, `index.css`, `vite-env.d.ts`
  - `components/canvas/`: `AstrolabeScene.tsx`, `CameraRig.tsx`, `ConnectionBeam.tsx`, `NamespaceZones.tsx`, `ServiceBlock3D.tsx`, `statusTheme.ts`
  - `components/docs/`: `MarkdownDrawer.tsx`
  - `components/hud/`: `CommandPalette.tsx`, `FilterBar.tsx`, `SelectionCard.tsx`, `TopBar.tsx`
  - `services/`: `topologyClient.ts`, `docClient.ts`
  - `store/`: `useAstrolabeStore.ts`
  - `types/`: `topology.ts`
  - `utils/`: `blastRadius.ts`
- `topology/`: `services.yaml` (fonte da verdade) e `topology.schema.json` (gerado)
- `docs/`: 9 arquivos Markdown fonte da verdade (espelhados automaticamente para `frontend/public/docs/`)
- `deploy/quadlets/`: `astrolabe-api.container` e `astrolabe-ui.container` (`AutoUpdate=registry`)
- `.github/workflows/`: `ci-secops.yml` e `deploy-pages.yml`
- `.agents/skills/astrolabe-cyberpunk-ux/SKILL.md`: skill de UX/UI Cyberpunk Neon e ergonomia HUD/WebGL
- `scripts/pin-actions.py`: pinagem de Actions por SHA de 40 caracteres

## Stack Oficial (100% Open Source)
- Backend: Python 3.14, `uv`, `ruff`, `ty`, `pytest`, FastAPI, Pydantic v2, `structlog`, `uvloop`.
- Frontend: React 19, TypeScript, Tailwind CSS v4, Biome (`frontend/biome.json`), Vite, Three.js / R3F / Drei, `pnpm`.
- Containers/Ops: Podman rootless, `fedora-minimal:45` (runtime API sem `pip`/`setuptools`/`wheel`), `alpine:3.24` + `nginx` oficial (UID `10001`), Quadlets com `ReadOnly=true`, `DropCapability=ALL`, `NoNewPrivileges=true`.
- Supply Chain: GitHub Actions com `permissions: {}` na raiz, SHAs de 40 caracteres, `zizmor --pedantic`, Gitleaks, Trivy (`CRITICAL,HIGH`), Syft (SPDX), Sigstore Cosign OIDC.

## Invariantes Obrigatorios
1. **Nao renomear nem mover pastas de topo** (`backend/`, `frontend/`, `topology/`, `docs/`, `deploy/quadlets/`, `.github/workflows/`, `scripts/`).
2. **Nao criar camadas artificiais (KISS/YAGNI)**: manter `astrolabe_api/` plano e a estrutura atual de `frontend/src/`. So propor subpastas novas se um arquivo crescer demais ou surgir novo dominio real.
3. **Fonte da verdade vs. artefatos gerados**:
   - Editar documentacao apenas em `docs/*.md` (NUNCA editar `frontend/public/docs/*.md`).
   - `frontend/public/data/topology.json` e `frontend/public/docs/*.md` sao ignorados em `frontend/.gitignore` e recriados via `uv run --project backend astrolabe-export` (ou `just gate`).
   - NAO editar manualmente `topology/topology.schema.json`.
4. **Seguranca**:
   - `probe_url` deve continuar fora do snapshot publico (`topology.json`).
   - Preservar sanitizacao Markdown (`rehype-sanitize`) e cabecalhos CSP / `X-Frame-Options: DENY` / `nosniff` em `frontend/nginx.conf`.
   - Nao alterar `Containerfile`s, `deploy/quadlets/`, `backend/uv.lock`, `frontend/pnpm-lock.yaml` ou `.github/workflows/` sem pedido explicito.
5. **Tooling moderno**: Nao introduzir `pip`, `virtualenv`, `poetry`, `flake8`, `black`, `isort`, `npm` ou `docker`.
6. **Ambientes**: Fedora 45 (`dnf5`, `systemd --user`, SELinux Enforcing com `:Z`/`:z`) e macOS Apple Silicon M2 (`podman machine` com limites de memoria `256M`/`64M`).

## Protocolo de Trabalho na IDE
- **Plan-first**: antes de mover, dividir ou reescrever mais de 1 arquivo, apresentar plano enxuto (arquivo -> mudanca -> justificativa) e aguardar confirmacao.
- **Testes colocados**: novos testes frontend devem ficar junto ao utilitario (ex.: `frontend/src/utils/blastRadius.test.ts`).
- **Validacao**: rodar `just gate` apos cada lote de alteracoes. Se alterar imports em `backend/src/`, `cli.py`, `main.py` ou `.containerignore`, validar tambem o `podman build` local antes de integrar na `main`.

## Comandos Principais
- Gate completo: `just gate`
- Listar receitas: `just --list`
