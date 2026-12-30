from datetime import UTC, datetime
from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator

ServiceStatus = Literal["healthy", "building", "error"]
EdgeDirection = Literal["unidirectional", "bidirectional"]
TopologyMode = Literal["snapshot", "live"]
IncidentSeverity = Literal["sev1", "sev2", "sev3"]
Position3D = tuple[float, float, float]


class NodeMetrics(BaseModel):
    """SRE telemetry summary attached to a service node."""

    rps: float | None = Field(default=None, ge=0.0)
    p95_ms: float | None = Field(default=None, ge=0.0)
    error_rate: float | None = Field(default=None, ge=0.0, le=100.0)


class AIOpsHint(BaseModel):
    """Read-only AIOps RCA explanation associated with a service."""

    summary: str = Field(min_length=1, max_length=300)
    root_cause: str = Field(min_length=1, max_length=500)
    recommendation: str = Field(min_length=1, max_length=500)
    model: str = Field(default="gemini-3.8-flash", min_length=1, max_length=80)


class ServiceSLO(BaseModel):
    """SLI/SLO targets and remaining Error Budget for SRE governance."""

    availability_target: float = Field(ge=0.0, le=100.0)
    latency_p95_target_ms: float = Field(gt=0.0)
    error_budget_remaining_pct: float = Field(ge=0.0, le=100.0)
    window: str = Field(default="30d", min_length=1, max_length=16)


class IncidentRunbook(BaseModel):
    """Read-only SRE triage and mitigation checklist for a service."""

    title: str = Field(min_length=1, max_length=120)
    severity: IncidentSeverity = "sev2"
    steps: list[str] = Field(min_length=1, max_length=8)


class ResourceFootprint(BaseModel):
    """FinOps resource budget and monthly Edge vs. Managed Cloud cost comparison."""

    memory_max_mb: int = Field(gt=0)
    cpu_quota_pct: int = Field(gt=0, le=1600)
    monthly_edge_usd: float = Field(ge=0.0)
    monthly_cloud_equiv_usd: float = Field(ge=0.0)
    cloud_equiv_label: str = Field(default="Managed Cloud", min_length=1, max_length=80)


class ServiceNode(BaseModel):
    """Single 3D service block in the Astrolabe graph."""

    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$")
    name: str = Field(min_length=1, max_length=80)
    host: str = Field(min_length=1, max_length=100)
    cloud: str = Field(min_length=1, max_length=100)
    namespace: str = Field(min_length=1, max_length=64)
    status: ServiceStatus
    doc_path: str = Field(pattern=r"^docs/[a-z0-9][a-z0-9-]*\.md$")
    position: Position3D
    tags: list[str] = Field(default_factory=list)
    metrics: NodeMetrics = Field(default_factory=NodeMetrics)
    slo: ServiceSLO | None = None
    resources: ResourceFootprint | None = None
    runbook: IncidentRunbook | None = None
    aiops_rca: AIOpsHint | None = None
    # Excluido automaticamente da serializacao JSON (nunca vaza no modo publico)
    probe_url: str | None = Field(default=None, exclude=True)


class ServiceEdge(BaseModel):
    """Directed or bidirectional connection between two service nodes."""

    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$")
    source: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$")
    target: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$")
    protocol: str = Field(min_length=1, max_length=64)
    direction: EdgeDirection = "unidirectional"
    critical: bool = False


class TopologyMeta(BaseModel):
    """Global header metadata rendered by the Astrolabe HUD."""

    title: str = "ASTROLABE // DEVSECOPS & AIOPS"
    mode: TopologyMode = "snapshot"
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class TopologySnapshot(BaseModel):
    """Validated topology contract shared between Python backend and WebGL frontend."""

    meta: TopologyMeta = Field(default_factory=TopologyMeta)
    nodes: list[ServiceNode] = Field(min_length=1)
    edges: list[ServiceEdge] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_graph_integrity(self) -> Self:
        node_ids: set[str] = set()
        for node in self.nodes:
            if node.id in node_ids:
                msg = f"Duplicate node id detected: {node.id}"
                raise ValueError(msg)
            node_ids.add(node.id)

        edge_ids: set[str] = set()
        for edge in self.edges:
            if edge.id in edge_ids:
                msg = f"Duplicate edge id detected: {edge.id}"
                raise ValueError(msg)
            edge_ids.add(edge.id)

            if edge.source == edge.target:
                msg = f"Self-loop edge is not allowed: {edge.id}"
                raise ValueError(msg)
            if edge.source not in node_ids:
                msg = f"Edge '{edge.id}' references unknown source node '{edge.source}'"
                raise ValueError(msg)
            if edge.target not in node_ids:
                msg = f"Edge '{edge.id}' references unknown target node '{edge.target}'"
                raise ValueError(msg)

        return self


class DocumentResponse(BaseModel):
    """Markdown documentation payload returned by /api/docs/{slug}."""

    slug: str
    doc_path: str
    content: str
