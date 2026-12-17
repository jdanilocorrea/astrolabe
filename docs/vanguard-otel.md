# vanguard-otel

**OpenTelemetry Collector Contrib** responsável por receber traces e métricas OTLP HTTP da `vanguard-api` na porta interna `4318` e encaminhá-los ao `vanguard-vm`.

## Pipeline de Telemetria
* **Receivers:** `otlp` (gRPC `4317` / HTTP `4318`, somente interno)
* **Processors:** `memory_limiter` (`128 MiB`) + `batch` (`5s`)
* **Exporters:** `otlphttp/victoriametrics` para métricas e `debug` para inspeção local de traces
* **Hardening:** `ReadOnly=true`, `DropCapability=ALL`, config montada com `:ro,Z` (SELinux Enforcing)
