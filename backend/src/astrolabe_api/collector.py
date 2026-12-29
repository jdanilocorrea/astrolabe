import asyncio
import math
import time
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

import httpx

from astrolabe_api.schemas import NodeMetrics, ServiceNode, ServiceStatus, TopologySnapshot


async def _probe_single_node(
    client: httpx.AsyncClient,
    node: ServiceNode,
) -> ServiceStatus:
    """Execute a read-only HTTP probe against an internal service endpoint."""
    if not node.probe_url:
        return node.status

    try:
        response = await client.get(node.probe_url)
    except httpx.HTTPError:
        return "error"

    return "healthy" if 200 <= response.status_code < 300 else "error"


async def _query_vm_scalar(
    client: httpx.AsyncClient,
    vm_url: str,
    promql: str,
) -> float | None:
    """Execute a read-only instant PromQL query and return a finite scalar or None."""
    try:
        resp = await client.get(
            f"{vm_url.rstrip('/')}/api/v1/query",
            params={"query": promql},
        )
        if resp.status_code != 200:
            return None
        payload: dict[str, Any] = resp.json()
    except (httpx.HTTPError, ValueError):
        return None

    results = payload.get("data", {}).get("result", [])
    if not isinstance(results, list) or not results:
        return None

    value_pair = results[0].get("value")
    if not isinstance(value_pair, list) or len(value_pair) < 2:
        return None

    try:
        parsed = float(value_pair[1])
    except (TypeError, ValueError):
        return None

    return parsed if math.isfinite(parsed) and parsed >= 0.0 else None


async def _fetch_vanguard_api_metrics(
    client: httpx.AsyncClient,
    vm_url: str,
    fallback: NodeMetrics,
) -> NodeMetrics:
    """Fetch live Golden Signals for vanguard-api from VictoriaMetrics with safe fallback."""
    rps_q = "sum(rate(http_server_request_duration_seconds_count[5m]))"
    p95_q = (
        "1000 * histogram_quantile(0.95, "
        "sum(rate(http_server_request_duration_seconds_bucket[5m])) by (le))"
    )
    err_q = (
        "100 * (sum(rate(http_server_request_duration_seconds_count"
        '{http_response_status_code=~"5.."}[5m])) '
        "/ clamp_min(sum(rate(http_server_request_duration_seconds_count[5m])), 1e-9))"
    )

    rps, p95_ms, error_rate = await asyncio.gather(
        _query_vm_scalar(client, vm_url, rps_q),
        _query_vm_scalar(client, vm_url, p95_q),
        _query_vm_scalar(client, vm_url, err_q),
    )

    return NodeMetrics(
        rps=round(rps, 2) if rps is not None else fallback.rps,
        p95_ms=round(p95_ms, 2) if p95_ms is not None else fallback.p95_ms,
        error_rate=min(100.0, round(error_rate, 2))
        if error_rate is not None
        else fallback.error_rate,
    )


async def enrich_live_status(
    snapshot: TopologySnapshot,
    timeout_seconds: float = 1.5,
    vm_url: str | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> TopologySnapshot:
    """Concurrently probe nodes and optionally enrich Golden Signals from VictoriaMetrics."""
    async with httpx.AsyncClient(timeout=timeout_seconds, transport=transport) as client:
        statuses = await asyncio.gather(
            *(_probe_single_node(client, node) for node in snapshot.nodes)
        )

        api_metrics: NodeMetrics | None = None
        if vm_url:
            api_node = next((n for n in snapshot.nodes if n.id == "vanguard-api"), None)
            if api_node is not None:
                api_metrics = await _fetch_vanguard_api_metrics(client, vm_url, api_node.metrics)

    updated_nodes: list[ServiceNode] = []
    for node, status in zip(snapshot.nodes, statuses, strict=True):
        updates: dict[str, Any] = {"status": status}
        if node.id == "vanguard-api" and api_metrics is not None:
            updates["metrics"] = api_metrics
        updated_nodes.append(node.model_copy(update=updates))

    updated_meta = snapshot.meta.model_copy(
        update={"mode": "live", "updated_at": datetime.now(UTC)}
    )
    return snapshot.model_copy(update={"meta": updated_meta, "nodes": updated_nodes})


class LiveTopologyCache:
    """Short-lived in-memory TTL cache with asyncio.Lock to protect VictoriaMetrics."""

    def __init__(
        self,
        ttl_seconds: float = 5.0,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._ttl_seconds = max(0.0, ttl_seconds)
        self._clock = clock
        self._lock = asyncio.Lock()
        self._cached_snapshot: TopologySnapshot | None = None
        self._cached_at: float = 0.0

    def _get_fresh(self) -> TopologySnapshot | None:
        if (
            self._cached_snapshot is not None
            and self._ttl_seconds > 0.0
            and (self._clock() - self._cached_at) < self._ttl_seconds
        ):
            return self._cached_snapshot
        return None

    async def get_or_refresh(
        self,
        load_snapshot: Callable[[], TopologySnapshot],
        *,
        timeout_seconds: float = 1.5,
        vm_url: str | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> TopologySnapshot:
        if self._ttl_seconds <= 0.0:
            return await enrich_live_status(
                load_snapshot(),
                timeout_seconds=timeout_seconds,
                vm_url=vm_url,
                transport=transport,
            )

        cached = self._get_fresh()
        if cached is not None:
            return cached

        async with self._lock:
            cached = self._get_fresh()
            if cached is not None:
                return cached

            enriched = await enrich_live_status(
                load_snapshot(),
                timeout_seconds=timeout_seconds,
                vm_url=vm_url,
                transport=transport,
            )
            self._cached_snapshot = enriched
            self._cached_at = self._clock()
            return enriched
