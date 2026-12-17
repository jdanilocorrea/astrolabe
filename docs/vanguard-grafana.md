# vanguard-grafana

Interface **Grafana OSS** pré-provisionada de forma declarativa (Infrastructure as Code), exibindo os **4 Golden Signals** e a telemetria do motor nativo Rust.

## Provisionamento Automático
* **Datasource padrão:** VictoriaMetrics (`http://vanguard-vm:8428`) sem edição manual
* **Dashboard SRE:** `Vanguard API — SRE Golden Signals & Rust Engine`
* **Segurança:** senha administrativa via Podman Secret (`vanguard_grafana_pass`), telemetria externa desativada e escuta apenas em `127.0.0.1:3000`
