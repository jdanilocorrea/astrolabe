# vanguard-vm

Armazenamento de séries temporais **VictoriaMetrics Single-Node** otimizado para baixo consumo de memória (compatível tanto com Fedora 45 quanto com macOS M2 de 8 GiB RAM).

## Configuração
* **Retenção:** `7d` com nomenclatura compatível Prometheus (`-opentelemetry.usePrometheusNaming`)
* **Exposição:** apenas loopback `127.0.0.1:8428`
* **Consumidores:** `vanguard-grafana` (dashboards SRE), `vanguard-holmes` (consultas PromQL *read-only*) e `astrolabe-api` (Golden Signals em Live Ops)

## Decisão Arquitetural (ADR)
* **Por que VictoriaMetrics em vez de Prometheus clássico:** binário único com consumo de RAM e disco drasticamente menor, ingestão OTLP HTTP nativa e compatibilidade completa com PromQL para Grafana e HolmesGPT.
* **Proteção contra rajadas:** o Control Plane do Astrolabe consulta RPS, latência p95 e taxa de erro 5xx atrás de um `LiveTopologyCache` com TTL configurável e `asyncio.Lock` (coalescing de requisições simultâneas).

## Consulta de Métricas Ativas
~~~zsh
curl -fsS 'http://127.0.0.1:8428/api/v1/label/__name__/values'
~~~

## Evidências & Código
* [backend/src/astrolabe_api/collector.py](https://github.com/jdanilocorrea/astrolabe/blob/main/backend/src/astrolabe_api/collector.py) — consultas PromQL (`rps`, `p95_ms`, `error_rate`) com fallback seguro e `LiveTopologyCache`
* [backend/tests/test_collector.py](https://github.com/jdanilocorrea/astrolabe/blob/main/backend/tests/test_collector.py) — testes de TTL, coalescing concorrente e resiliência a erro de rede
