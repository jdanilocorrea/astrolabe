# vanguard-otel

**OpenTelemetry Collector Contrib** responsável por receber traces e métricas OTLP HTTP da `vanguard-api` na porta interna `4318` e encaminhá-los ao `vanguard-vm`.

## Pipeline de Telemetria
* **Receivers:** `otlp` (gRPC `4317` / HTTP `4318`, somente interno)
* **Processors:** `memory_limiter` (`128 MiB`) + `batch` (`5s`)
* **Exporters:** `otlphttp/victoriametrics` para métricas e `debug` para inspeção local de traces
* **Hardening:** `ReadOnly=true`, `DropCapability=ALL`, config montada com `:ro,Z` (SELinux Enforcing)

## Decisão Arquitetural (ADR)
* **Desacoplamento por padrão aberto (OTLP):** instrumentar a aplicação com OpenTelemetry evita *vendor lock-in* — trocar o backend de métricas/traces (VictoriaMetrics, Datadog, Grafana Cloud) requer apenas ajustar o `exporter` do collector.
* **`memory_limiter` + `batch`:** protege o host contra picos de cardinalidade e reduz I/O de rede, essencial sob orçamentos rígidos de RAM.

## Evidências & Código
* [topology/services.yaml](https://github.com/jdanilocorrea/astrolabe/blob/main/topology/services.yaml) — pipeline `api-to-otel` → `otel-to-vm` (`OTLP HTTP`)
* [README.md](https://github.com/jdanilocorrea/astrolabe/blob/main/README.md) — arquitetura dual-mode e operação com Podman Quadlets
