import { Html, Line } from "@react-three/drei";
import { useMemo } from "react";
import type { ServiceNode } from "../../types/topology";

interface NamespaceZonesProps {
	nodes: ServiceNode[];
	activeNamespace: string | null;
}

interface ZoneBox {
	name: string;
	centerX: number;
	centerZ: number;
	width: number;
	depth: number;
	labelX: number;
	labelZ: number;
	borderPoints: [number, number, number][];
}

export function NamespaceZones({
	nodes,
	activeNamespace,
}: NamespaceZonesProps) {
	const zones = useMemo<ZoneBox[]>(() => {
		const grouped = new Map<string, ServiceNode[]>();
		for (const node of nodes) {
			const list = grouped.get(node.namespace) ?? [];
			list.push(node);
			grouped.set(node.namespace, list);
		}

		const result: ZoneBox[] = [];
		for (const [name, list] of grouped.entries()) {
			let minX = Number.POSITIVE_INFINITY;
			let maxX = Number.NEGATIVE_INFINITY;
			let minZ = Number.POSITIVE_INFINITY;
			let maxZ = Number.NEGATIVE_INFINITY;

			for (const n of list) {
				minX = Math.min(minX, n.position[0]);
				maxX = Math.max(maxX, n.position[0]);
				minZ = Math.min(minZ, n.position[2]);
				maxZ = Math.max(maxZ, n.position[2]);
			}

			const pad = 1.9;
			const x1 = minX - pad;
			const x2 = maxX + pad;
			const z1 = minZ - pad;
			const z2 = maxZ + pad;

			result.push({
				name,
				centerX: (x1 + x2) / 2,
				centerZ: (z1 + z2) / 2,
				width: x2 - x1,
				depth: z2 - z1,
				// Canto superior esquerdo da zona (estilo diagrama arquitetural, livre de blocos e rotulos)
				labelX: x1 + 0.15,
				labelZ: z1 + 0.15,
				borderPoints: [
					[x1, 0.02, z1],
					[x2, 0.02, z1],
					[x2, 0.02, z2],
					[x1, 0.02, z2],
					[x1, 0.02, z1],
				],
			});
		}

		return result;
	}, [nodes]);

	return (
		<group>
			{zones.map((zone) => {
				const isDimmed =
					activeNamespace !== null && activeNamespace !== zone.name;
				return (
					<group key={zone.name}>
						<mesh
							rotation={[-Math.PI / 2, 0, 0]}
							position={[zone.centerX, 0.01, zone.centerZ]}
						>
							<planeGeometry args={[zone.width, zone.depth]} />
							<meshBasicMaterial
								color="#00f0ff"
								transparent
								opacity={isDimmed ? 0.015 : 0.045}
								depthWrite={false}
							/>
						</mesh>
						<Line
							points={zone.borderPoints}
							color="#00d9ff"
							lineWidth={1}
							dashed
							dashSize={0.45}
							gapSize={0.28}
							transparent
							opacity={isDimmed ? 0.12 : 0.38}
						/>
						<Html
							position={[zone.labelX, 0.06, zone.labelZ]}
							zIndexRange={[10, 0]}
							style={{ pointerEvents: "none" }}
						>
							<div
								className={`whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase transition-opacity ${
									isDimmed
										? "border-cyan-400/15 bg-[#061124]/45 text-cyan-400/35"
										: "border-cyan-400/50 bg-[#050d1e]/90 text-cyan-300 shadow-[0_0_10px_rgba(0,240,255,0.18)]"
								}`}
							>
								{`NS // ${zone.name}`}
							</div>
						</Html>
					</group>
				);
			})}
		</group>
	);
}
