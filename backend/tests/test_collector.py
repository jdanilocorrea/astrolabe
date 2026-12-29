import asyncio

import httpx

from astrolabe_api.collector import LiveTopologyCache, enrich_live_status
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


def test_live_topology_cache_reuses_snapshot_within_ttl_and_expires() -> None:
    now = [100.0]
    load_calls = 0
    http_calls = 0

    def load_snapshot() -> TopologySnapshot:
        nonlocal load_calls
        load_calls += 1
        return _sample_snapshot()

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal http_calls
        http_calls += 1
        if request.url.host == "vanguard-vm":
            return httpx.Response(
                200,
                json={"status": "success", "data": {"result": [{"value": [0, "12.5"]}]}},
            )
        return httpx.Response(200)

    cache = LiveTopologyCache(ttl_seconds=5.0, clock=lambda: now[0])
    transport = httpx.MockTransport(handler)

    async def scenario() -> tuple[TopologySnapshot, TopologySnapshot, TopologySnapshot]:
        first = await cache.get_or_refresh(
            load_snapshot,
            vm_url="http://vanguard-vm:8428",
            transport=transport,
        )
        now[0] = 104.9
        second = await cache.get_or_refresh(
            load_snapshot,
            vm_url="http://vanguard-vm:8428",
            transport=transport,
        )
        now[0] = 105.0
        third = await cache.get_or_refresh(
            load_snapshot,
            vm_url="http://vanguard-vm:8428",
            transport=transport,
        )
        return first, second, third

    first, second, third = asyncio.run(scenario())

    assert first is second
    assert third is not first
    assert load_calls == 2
    # 2 nos sondados + 3 queries PromQL por coleta = 5 requests por coleta
    assert http_calls == 10


def test_live_topology_cache_coalesces_concurrent_requests() -> None:
    load_calls = 0
    http_calls = 0

    def load_snapshot() -> TopologySnapshot:
        nonlocal load_calls
        load_calls += 1
        return _sample_snapshot()

    async def slow_handler(request: httpx.Request) -> httpx.Response:
        nonlocal http_calls
        http_calls += 1
        await asyncio.sleep(0.02)
        if request.url.host == "vanguard-vm":
            return httpx.Response(
                200,
                json={"status": "success", "data": {"result": [{"value": [0, "7.0"]}]}},
            )
        return httpx.Response(200)

    cache = LiveTopologyCache(ttl_seconds=5.0)
    transport = httpx.MockTransport(slow_handler)

    async def burst() -> list[TopologySnapshot]:
        return list(
            await asyncio.gather(
                *(
                    cache.get_or_refresh(
                        load_snapshot,
                        vm_url="http://vanguard-vm:8428",
                        transport=transport,
                    )
                    for _ in range(5)
                )
            )
        )

    results = asyncio.run(burst())

    assert len(results) == 5
    assert all(item is results[0] for item in results)
    assert load_calls == 1
    assert http_calls == 5
