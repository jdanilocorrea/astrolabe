import { describe, expect, it } from "vitest";
import type { ServiceNode } from "../types/topology";
import { formatMemoryMb, formatUsd, summarizeFinOps } from "./finops";

function makeNode(
	id: string,
	namespace: string,
	status: ServiceNode["status"],
	resources?: ServiceNode["resources"],
): ServiceNode {
	return {
		id,
		name: id,
		host: "jdctux-fedora",
		cloud: "Fedora 45",
		namespace,
		status,
		doc_path: `docs/${id}.md`,
		position: [0, 0, 0],
		tags: [],
		metrics: { rps: null, p95_ms: null, error_rate: null },
		resources,
		aiops_rca: null,
	};
}

describe("summarizeFinOps", () => {
	it("retorna zeros seguros para lista vazia ou nos sem resources", () => {
		const empty = summarizeFinOps([]);
		expect(empty.serviceCount).toBe(0);
		expect(empty.monthlySavingsUsd).toBe(0);
		expect(empty.savingsPct).toBe(0);
		expect(empty.byNamespace).toEqual([]);

		const noRes = summarizeFinOps([
			makeNode("svc-a", "vanguard-net", "healthy"),
		]);
		expect(noRes.serviceCount).toBe(0);
		expect(noRes.memoryMaxMb).toBe(0);
	});

	it("agrega custos, RAM ativa vs total e economia por namespace ordenado por custo cloud", () => {
		const nodes: ServiceNode[] = [
			makeNode("vanguard-api", "vanguard-net", "healthy", {
				memory_max_mb: 256,
				cpu_quota_pct: 100,
				monthly_edge_usd: 2.0,
				monthly_cloud_equiv_usd: 20.0,
				cloud_equiv_label: "ECS",
			}),
			makeNode("vanguard-db", "vanguard-net", "healthy", {
				memory_max_mb: 512,
				cpu_quota_pct: 100,
				monthly_edge_usd: 3.0,
				monthly_cloud_equiv_usd: 30.0,
				cloud_equiv_label: "RDS",
			}),
			makeNode("ollama-inference", "ai-net", "error", {
				memory_max_mb: 2048,
				cpu_quota_pct: 200,
				monthly_edge_usd: 0.0,
				monthly_cloud_equiv_usd: 45.0,
				cloud_equiv_label: "GPU Node",
			}),
			makeNode("astrolabe-ui", "astrolabe-edge", "healthy", {
				memory_max_mb: 64,
				cpu_quota_pct: 50,
				monthly_edge_usd: 0.5,
				monthly_cloud_equiv_usd: 5.0,
				cloud_equiv_label: "CloudFront",
			}),
		];

		const summary = summarizeFinOps(nodes);

		expect(summary.serviceCount).toBe(4);
		expect(summary.memoryMaxMb).toBe(2880);
		// Exclui ollama-inference (status error / offline) da RAM ativa
		expect(summary.activeMemoryMaxMb).toBe(832);
		expect(summary.monthlyEdgeUsd).toBe(5.5);
		expect(summary.monthlyCloudEquivUsd).toBe(100.0);
		expect(summary.monthlySavingsUsd).toBe(94.5);
		expect(summary.savingsPct).toBe(94.5);

		expect(summary.byNamespace.map((n) => n.namespace)).toEqual([
			"vanguard-net",
			"ai-net",
			"astrolabe-edge",
		]);
		expect(summary.byNamespace[0]).toMatchObject({
			namespace: "vanguard-net",
			serviceCount: 2,
			memoryMaxMb: 768,
			activeMemoryMaxMb: 768,
			monthlyEdgeUsd: 5.0,
			monthlyCloudEquivUsd: 50.0,
			monthlySavingsUsd: 45.0,
			savingsPct: 90.0,
		});
		expect(summary.byNamespace[1]).toMatchObject({
			namespace: "ai-net",
			activeMemoryMaxMb: 0,
			savingsPct: 100.0,
		});
	});
});

describe("formatters FinOps", () => {
	it("formata memoria em MiB/GiB e valores em USD", () => {
		expect(formatMemoryMb(64)).toBe("64 MiB");
		expect(formatMemoryMb(1024)).toBe("1 GiB");
		expect(formatMemoryMb(1536)).toBe("1.5 GiB");
		expect(formatUsd(19.5)).toBe("$19.50");
	});
});
