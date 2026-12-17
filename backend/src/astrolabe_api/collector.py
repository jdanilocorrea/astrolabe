import asyncio
from datetime import UTC, datetime

import httpx

from astrolabe_api.schemas import ServiceNode, ServiceStatus, TopologySnapshot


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


async def enrich_live_status(
    snapshot: TopologySnapshot,
    timeout_seconds: float = 1.5,
) -> TopologySnapshot:
    """Concurrently probe nodes with probe_url and return an updated live snapshot."""
    async with httpx.AsyncClient(timeout=timeout_seconds) as client:
        statuses = await asyncio.gather(
            *(_probe_single_node(client, node) for node in snapshot.nodes)
        )

    updated_nodes = [
        node.model_copy(update={"status": status})
        for node, status in zip(snapshot.nodes, statuses, strict=True)
    ]
    updated_meta = snapshot.meta.model_copy(
        update={"mode": "live", "updated_at": datetime.now(UTC)}
    )
    return snapshot.model_copy(update={"meta": updated_meta, "nodes": updated_nodes})
