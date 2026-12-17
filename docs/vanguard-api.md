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

## Verificação Rápida
~~~zsh
curl -fsS [http://127.0.0.1:8080/healthz](http://127.0.0.1:8080/healthz)
curl -fsS [http://127.0.0.1:8080/readyz](http://127.0.0.1:8080/readyz)
~~~
