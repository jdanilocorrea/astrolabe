# astrolabe-ui

Frontend interativo **2D/3D WebGL** do portfólio **ASTROLABE // DEVSECOPS & AIOPS**, exibindo a topologia de serviços em blocos 3D com bordas neon pulsantes por status.

## Funcionalidades Ativas
* **Cena Unificada 3D / 2D:** alternância suave entre visão isométrica orbital e grafo superior estilo Obsidian sobre malha quadriculada, com `SceneErrorBoundary` e recuperação de `webglcontextlost`
* **Documentação Viva (`docs/*.md`):** Drawer Cyberpunk inline com decodificação UTF-8 estrita, sanitização XSS (`rehype-sanitize`) e botão de cópia nos blocos de código
* **Operação & AIOps:** filtros combinados por Status/Namespace/Cloud/Stack, busca rápida (`Ctrl+K` com *camera fly-to*), Tour Guiado, *Deep-Linking* por URL e simulador de *Blast Radius*
* **Empacotamento:** container *rootless* `alpine:3.24` + `nginx` oficial em `UID 10001`, `ReadOnly=true` (`127.0.0.1:3080`) e publicação estática sanitizada no GitHub Pages

## Decisão Arquitetural (ADR)
* **Dual-Mode (`static` vs. `live`):** permite demonstrar o portfólio publicamente no GitHub Pages sem backend exposto e sem vazar `probe_url`, mantendo exatamente o mesmo bundle React para operação Live Ops na rede `vanguard-net`.
* **Alpine 3.24 + Nginx oficial em UID 10001:** substitui imagens opinativas de terceiros para garantir controle total de `nginx.conf`, CSP estrita (`default-src 'self'`) e 0 CVEs `CRITICAL/HIGH` no gate do Trivy.

## Evidências & Código
* [frontend/Containerfile](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/Containerfile) — build multi-stage Node 22 + Alpine 3.24 rootless
* [frontend/nginx.conf](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/nginx.conf) — CSP estrita, `X-Frame-Options: DENY` e proxy `/api/`
* [deploy/quadlets/astrolabe-ui.container](https://github.com/jdanilocorrea/astrolabe/blob/main/deploy/quadlets/astrolabe-ui.container) — Quadlet `ReadOnly=true` (`MemoryMax=64M`)
* [deploy/ingress/vanguard-ingress.container](https://github.com/jdanilocorrea/astrolabe/blob/main/deploy/ingress/vanguard-ingress.container) — Edge Gateway separado na `vanguard-net`
