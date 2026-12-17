import asyncio

import httpx

from astrolabe_api.collector import enrich_live_status
from astrolabe_api.schemas import TopologySnapshot


def _sample_snapshot() -> TopologySnapshot:
    return TopologySnapshot.model_validate(
        {
            "meta": {"title": "ASTROLABE // DEVSECOPS & AIOPS", "mode": "snapshot"},
            "nodes": [
                {
                    "id": "vanguard-api",
                    "name": "vanguard-api",
                    "host": "jdctux-fedora",
                    "cloud": "Fedora 45",
                    "namespace": "vanguard-net",
                    "status": "building",
                    "doc_path": "docs/vanguard-api.md",
                    "position": [0.0, 0.0, 0.0],
                    "probe_url": "http://vanguard-api:8080/readyz",
                    "metrics": {"rps": 1.0, "p95_ms": 10.0, "error_rate": 0.0},
                },
                {
                    "id": "down-svc",
                    "name": "down-svc",
                    "host": "jdctux-fedora",
                    "cloud": "Fedora 45",
                    "namespace": "vanguard-net",
                    "status": "healthy",
                    "doc_path": "docs/down-svc.md",
                    "position": [2.0, 0.0, 0.0],
                    "probe_url": "http://down-svc:8080/healthz",
                },
            ],
            "edges": [],
        }
    )


def test_enrich_live_status_probes_and_queries_victoriametrics() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "vanguard-api":
            return httpx.Response(200, json={"status": "ready"})
        if request.url.host == "down-svc":
            return httpx.Response(503, text="unavailable")
        if request.url.host == "vanguard-vm":
            query = request.url.params.get("query", "")
            if "histogram_quantile" in query:
                return httpx.Response(
                    200,
                    json={"status": "success", "data": {"result": [{"value": [0, "NaN"]}]}},
                )
            if "5.." in query:
                return httpx.Response(
                    200,
                    json={"status": "success", "data": {"result": [{"value": [0, "0.5"]}]}},
                )
            return httpx.Response(
                200,
                json={"status": "success", "data": {"result": [{"value": [0, "24.75"]}]}},
            )
        return httpx.Response(404)

    result = asyncio.run(
        enrich_live_status(
            _sample_snapshot(),
            vm_url="http://vanguard-vm:8428",
            transport=httpx.MockTransport(handler),
        )
    )

    assert result.meta.mode == "live"
    nodes_by_id = {n.id: n for n in result.nodes}
    assert nodes_by_id["vanguard-api"].status == "healthy"
    assert nodes_by_id["down-svc"].status == "error"
    assert nodes_by_id["vanguard-api"].metrics.rps == 24.75
    assert nodes_by_id["vanguard-api"].metrics.p95_ms == 10.0
    assert nodes_by_id["vanguard-api"].metrics.error_rate == 0.5


def test_enrich_live_status_handles_network_errors_without_crashing() -> None:
    def failing_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    result = asyncio.run(
        enrich_live_status(
            _sample_snapshot(),
            vm_url="http://vanguard-vm:8428",
            transport=httpx.MockTransport(failing_handler),
        )
    )

    nodes_by_id = {n.id: n for n in result.nodes}
    assert nodes_by_id["vanguard-api"].status == "error"
    assert nodes_by_id["down-svc"].status == "error"
    # Fallback de metricas preservado quando VictoriaMetrics esta inacessivel
    assert nodes_by_id["vanguard-api"].metrics.rps == 1.0
    assert nodes_by_id["vanguard-api"].metrics.p95_ms == 10.0
