export type ServiceStatus = "healthy" | "building" | "error";
export type EdgeDirection = "unidirectional" | "bidirectional";
export type TopologyMode = "snapshot" | "live";
export type IncidentSeverity = "sev1" | "sev2" | "sev3";
export type ViewMode = "3d" | "2d";

export interface NodeMetrics {
	rps: number | null;
	p95_ms: number | null;
	error_rate: number | null;
}

export interface AIOpsHint {
	summary: string;
	root_cause: string;
	recommendation: string;
	model: string;
}

export interface ServiceSLO {
	availability_target: number;
	latency_p95_target_ms: number;
	error_budget_remaining_pct: number;
	window: string;
}

export interface IncidentRunbook {
	title: string;
	severity: IncidentSeverity;
	steps: string[];
}

export interface ResourceFootprint {
	memory_max_mb: number;
	cpu_quota_pct: number;
	monthly_edge_usd: number;
	monthly_cloud_equiv_usd: number;
	cloud_equiv_label: string;
}

export interface ServiceNode {
	id: string;
	name: string;
	host: string;
	cloud: string;
	namespace: string;
	status: ServiceStatus;
	doc_path: string;
	position: [number, number, number];
	tags: string[];
	metrics: NodeMetrics;
	slo?: ServiceSLO | null;
	resources?: ResourceFootprint | null;
	runbook?: IncidentRunbook | null;
	aiops_rca: AIOpsHint | null;
}

export interface ServiceEdge {
	id: string;
	source: string;
	target: string;
	protocol: string;
	direction: EdgeDirection;
	critical: boolean;
}

export interface TopologyMeta {
	title: string;
	mode: TopologyMode;
	updated_at: string;
}

export interface TopologySnapshot {
	meta: TopologyMeta;
	nodes: ServiceNode[];
	edges: ServiceEdge[];
}
