# vanguard-vm

Armazenamento de séries temporais **VictoriaMetrics Single-Node** otimizado para baixo consumo de memória (compatível tanto com Fedora 45 quanto com macOS M2 de 8 GiB RAM).

## Configuração
* **Retenção:** `7d` com nomenclatura compatível Prometheus (`-opentelemetry.usePrometheusNaming`)
* **Exposição:** apenas loopback `127.0.0.1:8428`
* **Consumidores:** `vanguard-grafana` (dashboards SRE) e `vanguard-holmes` (consultas PromQL *read-only*)

## Consulta de Métricas Ativas
~~~zsh
curl -fsS '[http://127.0.0.1:8428/api/v1/label/__name__/values](http://127.0.0.1:8428/api/v1/label/__name__/values)'
~~~
