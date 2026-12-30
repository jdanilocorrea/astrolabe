# macos-m2-edge

Nó secundário em **macOS Golden Gate 27 (Apple Silicon M2 — 8 GiB RAM / 228 GiB APFS)** destinado à paridade operacional via `podman machine`.

## Status Atual (`building`)
* **Estratégia Cross-OS:** limites rígidos de RAM (`MemoryMax=256M` para API e `64M` para UI/Ingress) em todos os Quadlets dentro da VM Linux
* **Pendência:** habilitar build multi-arquitetura (`linux/amd64` + `linux/arm64`) no pipeline do GHCR e replicar as units via `podman machine ssh`

## Decisão Arquitetural (ADR)
* **Por que `MemoryMax` estrito desde o dia 1:** projetar para uma máquina de 8 GiB RAM (com VM `podman machine` limitada a 2–3 GiB) elimina desperdício de memória, melhora previsibilidade FinOps e evita OOM kills em ambientes compactos.
* **Por que Podman Rootless + Quadlets em vez de Docker Desktop:** zero daemon root, integração nativa com `systemd --user`, `AutoUpdate=registry` e paridade operacional entre Fedora 45 e macOS.

## Evidências & Código
* [deploy/quadlets/astrolabe-api.container](https://github.com/jdanilocorrea/astrolabe/blob/main/deploy/quadlets/astrolabe-api.container) — `MemoryMax=256M`, `ReadOnly=true`, `DropCapability=ALL`
* [deploy/quadlets/astrolabe-ui.container](https://github.com/jdanilocorrea/astrolabe/blob/main/deploy/quadlets/astrolabe-ui.container) — `MemoryMax=64M`, `CPUQuota=50%`
* [frontend/src/components/canvas/AstrolabeScene.tsx](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/src/components/canvas/AstrolabeScene.tsx) — proteção `webglcontextlost` para hosts com 8 GiB RAM
