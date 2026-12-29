import { describe, expect, it } from "vitest";
import type { ServiceEdge, ServiceNode } from "../types/topology";
import { computeBlastRadius, getEffectiveStatus } from "./blastRadius";

function makeNode(
	id: string,
	status: ServiceNode["status"] = "healthy",
): ServiceNode {
	return {
		id,
		name: id,
		host: "jdctux-fedora",
		cloud: "Fedora 45",
		namespace: "vanguard-net",
		status,
		doc_path: `docs/${id}.md`,
		position: [0, 0, 0],
		tags: [],
		metrics: { rps: null, p95_ms: null, error_rate: null },
		aiops_rca: null,
	};
}

function makeEdge(
	id: string,
	source: string,
	target: string,
	critical: boolean,
	protocol = "HTTP/2",
): ServiceEdge {
	return {
		id,
		source,
		target,
		protocol,
		direction: "unidirectional",
		critical,
	};
}

describe("computeBlastRadius", () => {
	it("retorna mapa vazio quando failedNodeId e nulo ou inexistente", () => {
		const nodes = [makeNode("api"), makeNode("db")];
		const edges = [makeEdge("api-db", "api", "db", true)];

		expect(computeBlastRadius(nodes, edges, null).size).toBe(0);
		expect(computeBlastRadius(nodes, edges, "ghost").size).toBe(0);
	});

	it("marca apenas a origem quando nenhum servico depende do no falho", () => {
		const nodes = [makeNode("gateway"), makeNode("api")];
		const edges = [makeEdge("gw-api", "gateway", "api", true)];

		const impacts = computeBlastRadius(nodes, edges, "gateway");

		expect(impacts.size).toBe(1);
		expect(impacts.get("gateway")).toEqual({
			nodeId: "gateway",
			severity: "origin",
			effectiveStatus: "error",
			viaEdgeId: null,
			protocol: null,
			causedBy: null,
		});
	});

	it("propaga impacto critico em cascata multi-hop", () => {
		const nodes = [makeNode("edge"), makeNode("api"), makeNode("db")];
		const edges = [
			makeEdge("edge-api", "edge", "api", true, "HTTPS"),
			makeEdge("api-db", "api", "db", true, "PostgreSQL"),
		];

		const impacts = computeBlastRadius(nodes, edges, "db");

		expect(impacts.size).toBe(3);
		expect(impacts.get("api")).toMatchObject({
			severity: "critical",
			effectiveStatus: "error",
			viaEdgeId: "api-db",
			protocol: "PostgreSQL",
			causedBy: "db",
		});
		expect(impacts.get("edge")).toMatchObject({
			severity: "critical",
			effectiveStatus: "error",
			viaEdgeId: "edge-api",
			protocol: "HTTPS",
			causedBy: "api",
		});
	});

	it("propaga degradacao nao-critica sem escalar para erro em nos a montante", () => {
		const nodes = [makeNode("edge"), makeNode("api"), makeNode("cache")];
		const edges = [
			makeEdge("edge-api", "edge", "api", true),
			makeEdge("api-cache", "api", "cache", false, "Redis"),
		];

		const impacts = computeBlastRadius(nodes, edges, "cache");

		expect(impacts.get("api")).toMatchObject({
			severity: "degraded",
			effectiveStatus: "building",
			causedBy: "cache",
		});
		expect(impacts.get("edge")).toMatchObject({
			severity: "degraded",
			effectiveStatus: "building",
			causedBy: "api",
		});
	});

	it("promove no de degraded para critical em grafo diamante e repropaga", () => {
		const nodes = [
			makeNode("frontend"),
			makeNode("bff"),
			makeNode("worker"),
			makeNode("db"),
		];
		const edges = [
			// BFF depende de worker (nao critico) e diretamente de db (critico)
			makeEdge("bff-worker", "bff", "worker", false),
			makeEdge("worker-db", "worker", "db", false),
			makeEdge("bff-db", "bff", "db", true),
			makeEdge("fe-bff", "frontend", "bff", true),
		];

		const impacts = computeBlastRadius(nodes, edges, "db");

		expect(impacts.get("worker")?.severity).toBe("degraded");
		expect(impacts.get("bff")?.severity).toBe("critical");
		expect(impacts.get("bff")?.effectiveStatus).toBe("error");
		expect(impacts.get("frontend")?.severity).toBe("critical");
		expect(impacts.get("frontend")?.effectiveStatus).toBe("error");
	});

	it("termina corretamente em grafos com ciclo", () => {
		const nodes = [makeNode("svc-a"), makeNode("svc-b")];
		const edges = [
			makeEdge("a-b", "svc-a", "svc-b", true),
			makeEdge("b-a", "svc-b", "svc-a", true),
		];

		const impacts = computeBlastRadius(nodes, edges, "svc-a");

		expect(impacts.size).toBe(2);
		expect(impacts.get("svc-a")?.severity).toBe("origin");
		expect(impacts.get("svc-b")?.severity).toBe("critical");
	});
});

describe("getEffectiveStatus", () => {
	it("retorna status simulado quando afetado e status original caso contrario", () => {
		const healthy = makeNode("api", "healthy");
		const building = makeNode("worker", "building");
		const edges = [makeEdge("api-db", "api", "db", true)];
		const impacts = computeBlastRadius(
			[healthy, building, makeNode("db")],
			edges,
			"db",
		);

		expect(getEffectiveStatus(healthy, impacts)).toBe("error");
		expect(getEffectiveStatus(building, impacts)).toBe("building");
	});
});
