import { Html, Line } from "@react-three/drei";
import { useMemo } from "react";
import type { ServiceNode } from "../../types/topology";

interface NamespaceZonesProps {
	nodes: ServiceNode[];
}

interface ZoneBox {
	name: string;
	centerX: number;
	centerZ: number;
	width: number;
	depth: number;
	borderPoints: [number, number, number][];
}

export function NamespaceZones({ nodes }: NamespaceZonesProps) {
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

			const pad = 2.0;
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
			{zones.map((zone) => (
				<group key={zone.name}>
					<mesh
						rotation={[-Math.PI / 2, 0, 0]}
						position={[zone.centerX, 0.01, zone.centerZ]}
					>
						<planeGeometry args={[zone.width, zone.depth]} />
						<meshBasicMaterial
							color="#00f0ff"
							transparent
							opacity={0.04}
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
						opacity={0.34}
					/>
					<Html
						position={[
							zone.centerX - zone.width / 2 + 0.3,
							0.06,
							zone.centerZ - zone.depth / 2 + 0.35,
						]}
						transform
						rotation={[-Math.PI / 2, 0, 0]}
						distanceFactor={16}
						style={{ pointerEvents: "none" }}
					>
						<div className="whitespace-nowrap rounded border border-cyan-400/35 bg-[#061124]/80 px-2 py-0.5 text-[10px] tracking-[0.2em] text-cyan-300/80 uppercase">
							{`ns // ${zone.name}`}
						</div>
					</Html>
				</group>
			))}
		</group>
	);
}
