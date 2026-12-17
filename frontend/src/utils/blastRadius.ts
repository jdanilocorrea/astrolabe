import type {
	ServiceEdge,
	ServiceNode,
	ServiceStatus,
} from "../types/topology";

export type ImpactSeverity = "origin" | "critical" | "degraded";

export interface BlastImpact {
	nodeId: string;
	severity: ImpactSeverity;
	effectiveStatus: ServiceStatus;
	viaEdgeId: string | null;
	protocol: string | null;
	causedBy: string | null;
}

export function computeBlastRadius(
	nodes: ServiceNode[],
	edges: ServiceEdge[],
	failedNodeId: string | null,
): Map<string, BlastImpact> {
	const impacts = new Map<string, BlastImpact>();
	if (!failedNodeId || !nodes.some((n) => n.id === failedNodeId)) {
		return impacts;
	}

	impacts.set(failedNodeId, {
		nodeId: failedNodeId,
		severity: "origin",
		effectiveStatus: "error",
		viaEdgeId: null,
		protocol: null,
		causedBy: null,
	});

	// Propaga a queda do alvo (dependencia) para os chamadores (source -> target)
	const queue: string[] = [failedNodeId];

	while (queue.length > 0) {
		const currentId = queue.shift();
		if (!currentId) continue;

		const currentImpact = impacts.get(currentId);
		if (!currentImpact) continue;

		for (const edge of edges) {
			if (edge.target !== currentId) continue;

			const dependentId = edge.source;
			const nextSeverity: ImpactSeverity =
				edge.critical && currentImpact.effectiveStatus === "error"
					? "critical"
					: "degraded";
			const nextStatus: ServiceStatus =
				nextSeverity === "critical" ? "error" : "building";

			const existing = impacts.get(dependentId);
			if (
				!existing ||
				(existing.severity === "degraded" && nextSeverity === "critical")
			) {
				impacts.set(dependentId, {
					nodeId: dependentId,
					severity: nextSeverity,
					effectiveStatus: nextStatus,
					viaEdgeId: edge.id,
					protocol: edge.protocol,
					causedBy: currentId,
				});
				queue.push(dependentId);
			}
		}
	}

	return impacts;
}

export function getEffectiveStatus(
	node: ServiceNode,
	impacts: Map<string, BlastImpact>,
): ServiceStatus {
	return impacts.get(node.id)?.effectiveStatus ?? node.status;
}
