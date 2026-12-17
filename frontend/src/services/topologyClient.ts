import type { TopologySnapshot } from "../types/topology";

export interface LoadedTopology {
	snapshot: TopologySnapshot;
	source: "live-api" | "static-snapshot";
}

async function fetchWithTimeout(
	url: string,
	timeoutMs: number,
): Promise<Response> {
	const controller = new AbortController();
	const timer = window.setTimeout(() => controller.abort(), timeoutMs);
	try {
		return await fetch(url, {
			signal: controller.signal,
			headers: { Accept: "application/json" },
		});
	} finally {
		window.clearTimeout(timer);
	}
}

export async function fetchTopology(): Promise<LoadedTopology> {
	const dataMode = import.meta.env.VITE_DATA_MODE ?? "auto";

	if (dataMode !== "static") {
		const apiBase = import.meta.env.VITE_API_BASE_URL ?? "";
		const apiUrl = `${apiBase}/api/topology`;

		try {
			const liveResp = await fetchWithTimeout(apiUrl, 1500);
			if (liveResp.ok) {
				const snapshot = (await liveResp.json()) as TopologySnapshot;
				return { snapshot, source: "live-api" };
			}
		} catch {
			// Fallback silencioso para o modo Public Showcase (snapshot estatico sanitizado)
		}
	}

	const staticUrl = `${import.meta.env.BASE_URL}data/topology.json`;
	const staticResp = await fetchWithTimeout(staticUrl, 4000);
	if (!staticResp.ok) {
		throw new Error(`Falha ao carregar topologia (HTTP ${staticResp.status})`);
	}

	const snapshot = (await staticResp.json()) as TopologySnapshot;
	return { snapshot, source: "static-snapshot" };
}
