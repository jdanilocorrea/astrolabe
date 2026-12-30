# vanguard-grafana

Interface **Grafana OSS** pré-provisionada de forma declarativa (Infrastructure as Code), exibindo os **4 Golden Signals** e a telemetria do motor nativo Rust.

## Provisionamento Automático
* **Datasource padrão:** VictoriaMetrics (`http://vanguard-vm:8428`) sem edição manual
* **Dashboard SRE:** `Vanguard API — SRE Golden Signals & Rust Engine`
* **Segurança:** senha administrativa via Podman Secret (`vanguard_grafana_pass`), telemetria externa desativada e escuta apenas em `127.0.0.1:3000`

## Decisão Arquitetural (ADR)
* **Dashboards e Datasources como código:** evita drift operacional (ClickOps) — destruir e recriar o container restaura exatamente os painéis SRE e a conexão com o `vanguard-vm` em segundos.
* **Sondagem de saúde interna:** monitorado pelo Control Plane em Live Ops via `/api/health` com exclusão automática de `probe_url` no snapshot público.

## Evidências & Código
* [topology/services.yaml](https://github.com/jdanilocorrea/astrolabe/blob/main/topology/services.yaml) — vínculo `grafana-to-vm` (`PromQL / HTTP 8428`) e metadados do nó
* [backend/src/astrolabe_api/schemas.py](https://github.com/jdanilocorrea/astrolabe/blob/main/backend/src/astrolabe_api/schemas.py) — contrato Pydantic v2 garantindo `probe_url` fora do JSON público
