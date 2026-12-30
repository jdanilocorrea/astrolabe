import type { ServiceNode } from "../types/topology";

export interface NamespaceFinOpsSummary {
	namespace: string;
	serviceCount: number;
	memoryMaxMb: number;
	activeMemoryMaxMb: number;
	cpuQuotaPct: number;
	monthlyEdgeUsd: number;
	monthlyCloudEquivUsd: number;
	monthlySavingsUsd: number;
	savingsPct: number;
}

export interface FinOpsSummary {
	serviceCount: number;
	memoryMaxMb: number;
	activeMemoryMaxMb: number;
	cpuQuotaPct: number;
	monthlyEdgeUsd: number;
	monthlyCloudEquivUsd: number;
	monthlySavingsUsd: number;
	savingsPct: number;
	byNamespace: NamespaceFinOpsSummary[];
}

function round2(value: number): number {
	return Math.round(value * 100) / 100;
}

function calcSavings(
	edgeUsd: number,
	cloudUsd: number,
): { monthlySavingsUsd: number; savingsPct: number } {
	const savings = Math.max(0, round2(cloudUsd - edgeUsd));
	const pct = cloudUsd > 0 ? Math.round((savings / cloudUsd) * 1000) / 10 : 0;
	return { monthlySavingsUsd: savings, savingsPct: pct };
}

export function formatMemoryMb(memoryMb: number): string {
	if (memoryMb >= 1024) {
		const gib = memoryMb / 1024;
		return `${Number.isInteger(gib) ? gib : gib.toFixed(1)} GiB`;
	}
	return `${memoryMb} MiB`;
}

export function formatUsd(amount: number): string {
	return `$${amount.toFixed(2)}`;
}

export function summarizeFinOps(nodes: ServiceNode[]): FinOpsSummary {
	const grouped = new Map<
		string,
		{
			serviceCount: number;
			memoryMaxMb: number;
			activeMemoryMaxMb: number;
			cpuQuotaPct: number;
			monthlyEdgeUsd: number;
			monthlyCloudEquivUsd: number;
		}
	>();

	let totalServices = 0;
	let totalMemory = 0;
	let totalActiveMemory = 0;
	let totalCpu = 0;
	let totalEdge = 0;
	let totalCloud = 0;

	for (const node of nodes) {
		const res = node.resources;
		if (!res) continue;

		const isActive = node.status !== "error";
		const activeMem = isActive ? res.memory_max_mb : 0;

		totalServices += 1;
		totalMemory += res.memory_max_mb;
		totalActiveMemory += activeMem;
		totalCpu += res.cpu_quota_pct;
		totalEdge += res.monthly_edge_usd;
		totalCloud += res.monthly_cloud_equiv_usd;

		const current = grouped.get(node.namespace) ?? {
			serviceCount: 0,
			memoryMaxMb: 0,
			activeMemoryMaxMb: 0,
			cpuQuotaPct: 0,
			monthlyEdgeUsd: 0,
			monthlyCloudEquivUsd: 0,
		};

		current.serviceCount += 1;
		current.memoryMaxMb += res.memory_max_mb;
		current.activeMemoryMaxMb += activeMem;
		current.cpuQuotaPct += res.cpu_quota_pct;
		current.monthlyEdgeUsd += res.monthly_edge_usd;
		current.monthlyCloudEquivUsd += res.monthly_cloud_equiv_usd;
		grouped.set(node.namespace, current);
	}

	const byNamespace: NamespaceFinOpsSummary[] = Array.from(grouped.entries())
		.map(([namespace, acc]) => {
			const edge = round2(acc.monthlyEdgeUsd);
			const cloud = round2(acc.monthlyCloudEquivUsd);
			const { monthlySavingsUsd, savingsPct } = calcSavings(edge, cloud);
			return {
				namespace,
				serviceCount: acc.serviceCount,
				memoryMaxMb: acc.memoryMaxMb,
				activeMemoryMaxMb: acc.activeMemoryMaxMb,
				cpuQuotaPct: acc.cpuQuotaPct,
				monthlyEdgeUsd: edge,
				monthlyCloudEquivUsd: cloud,
				monthlySavingsUsd,
				savingsPct,
			};
		})
		.sort(
			(a, b) =>
				b.monthlyCloudEquivUsd - a.monthlyCloudEquivUsd ||
				a.namespace.localeCompare(b.namespace),
		);

	const roundedEdge = round2(totalEdge);
	const roundedCloud = round2(totalCloud);
	const { monthlySavingsUsd, savingsPct } = calcSavings(
		roundedEdge,
		roundedCloud,
	);

	return {
		serviceCount: totalServices,
		memoryMaxMb: totalMemory,
		activeMemoryMaxMb: totalActiveMemory,
		cpuQuotaPct: totalCpu,
		monthlyEdgeUsd: roundedEdge,
		monthlyCloudEquivUsd: roundedCloud,
		monthlySavingsUsd,
		savingsPct,
		byNamespace,
	};
}
