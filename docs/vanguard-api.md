# vanguard-api

Serviço principal da plataforma **Vanguard**, combinando produtividade em **Python 3.14** com cálculos estatísticos de alta performance em **Rust Edition 2024** via `PyO3`/`maturin`.

## Arquitetura & Stack
* **Runtime:** FastAPI + Uvicorn + `structlog` (JSON com correlação `trace_id`/`span_id`)
* **Motor Nativo:** crates `vanguard-core` (`#![forbid(unsafe_code)]`) e `vanguard-py`
* **Persistência:** `psycopg` v3 assíncrono conectado ao `vanguard-db` na rede privada `vanguard-net`
* **Entrega Contínua:** imagem publicada e assinada via Cosign OIDC no GHCR com `AutoUpdate=registry`

## Controles de Segurança
* Container *rootless* com `DropCapability=ALL`, `NoNewPrivileges=true` e `ReadOnly=true`
* Credenciais injetadas exclusivamente por **Podman Secret** (`vanguard_db_url`)
* Escuta restrita a `127.0.0.1:8080`

## Decisão Arquitetural (ADR)
* **Por que Python 3.14 + FastAPI + Rust PyO3:** mantém velocidade de entrega no Control Plane HTTP/Pydantic v2 enquanto isola rotinas intensivas de CPU em Rust seguro (`#![forbid(unsafe_code)]`).
* **Proteção contra rajadas em Live Ops:** o Control Plane do Astrolabe aplica cache TTL curto em memória com `asyncio.Lock` antes de sondar a API e consultar PromQL no `vanguard-vm`.

## Verificação Rápida
~~~zsh
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/readyz
~~~

## Evidências & Código
* [backend/src/astrolabe_api/collector.py](https://github.com/jdanilocorrea/astrolabe/blob/main/backend/src/astrolabe_api/collector.py) — sondas HTTP concorrentes, queries PromQL e `LiveTopologyCache`
* [backend/Containerfile](https://github.com/jdanilocorrea/astrolabe/blob/main/backend/Containerfile) — Fedora 45 minimal sem `pip`/`setuptools`/`wheel`
* [.github/workflows/ci-secops.yml](https://github.com/jdanilocorrea/astrolabe/blob/main/.github/workflows/ci-secops.yml) — Trivy, Syft SBOM e assinatura Cosign OIDC
