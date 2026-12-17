# macos-m2-edge

Nó secundário em **macOS Golden Gate 27 (Apple Silicon M2 — 8 GiB RAM / 228 GiB APFS)** destinado à paridade operacional via `podman machine`.

## Status Atual (`building`)
* **Estratégia Cross-OS:** limites rígidos de RAM (`MemoryMax=`) em todos os Quadlets dentro da VM Linux
* **Pendência:** habilitar build multi-arquitetura (`linux/amd64` + `linux/arm64`) no pipeline do GHCR e replicar as units via `podman machine ssh`
