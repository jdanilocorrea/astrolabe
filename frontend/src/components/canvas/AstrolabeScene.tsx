import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import type { ServiceNode } from "../../types/topology";
import { CameraRig } from "./CameraRig";
import { ConnectionBeam } from "./ConnectionBeam";
import { NamespaceZones } from "./NamespaceZones";
import { ServiceBlock3D } from "./ServiceBlock3D";

export function AstrolabeScene() {
	const topology = useAstrolabeStore((s) => s.topology);
	const hoveredNodeId = useAstrolabeStore((s) => s.hoveredNodeId);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const setHoveredNodeId = useAstrolabeStore((s) => s.setHoveredNodeId);
	const setSelectedNodeId = useAstrolabeStore((s) => s.setSelectedNodeId);

	const activeFocusId = hoveredNodeId ?? selectedNodeId;

	const { nodeMap, connectedNodeIds } = useMemo(() => {
		const map = new Map<string, ServiceNode>();
		const neighbors = new Set<string>();

		if (!topology) {
			return { nodeMap: map, connectedNodeIds: neighbors };
		}

		for (const node of topology.nodes) {
			map.set(node.id, node);
		}

		if (activeFocusId) {
			neighbors.add(activeFocusId);
			for (const edge of topology.edges) {
				if (edge.source === activeFocusId) neighbors.add(edge.target);
				if (edge.target === activeFocusId) neighbors.add(edge.source);
			}
		}

		return { nodeMap: map, connectedNodeIds: neighbors };
	}, [topology, activeFocusId]);

	return (
		<Canvas
			dpr={[1, 1.5]}
			camera={{ position: [12, 10.5, 14.5], fov: 44, near: 0.1, far: 140 }}
			onPointerMissed={() => setSelectedNodeId(null)}
		>
			<color attach="background" args={["#050914"]} />
			<fog attach="fog" args={["#050914", 24, 58]} />

			<ambientLight intensity={0.7} />
			<directionalLight
				position={[12, 18, 10]}
				intensity={1.1}
				color="#bceeff"
			/>
			<pointLight
				position={[-10, 6, -8]}
				intensity={1.2}
				color="#ff1f7a"
				distance={34}
			/>
			<pointLight
				position={[10, 6, 8]}
				intensity={1.2}
				color="#00f0ff"
				distance={34}
			/>

			{/* Malha quadriculada cyberpunk */}
			<gridHelper args={[38, 38, "#00d9ff", "#0e2742"]} position={[0, 0, 0]} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
				<planeGeometry args={[80, 80]} />
				<meshBasicMaterial color="#040812" />
			</mesh>

			{topology && <NamespaceZones nodes={topology.nodes} />}

			{topology?.edges.map((edge) => {
				const sourceNode = nodeMap.get(edge.source);
				const targetNode = nodeMap.get(edge.target);
				if (!sourceNode || !targetNode) return null;

				const isHighlighted =
					activeFocusId !== null &&
					(edge.source === activeFocusId || edge.target === activeFocusId);
				const isDimmed = activeFocusId !== null && !isHighlighted;

				return (
					<ConnectionBeam
						key={edge.id}
						edge={edge}
						sourceNode={sourceNode}
						targetNode={targetNode}
						isHighlighted={isHighlighted}
						isDimmed={isDimmed}
					/>
				);
			})}

			{topology?.nodes.map((node) => {
				const isDimmed =
					activeFocusId !== null && !connectedNodeIds.has(node.id);
				return (
					<ServiceBlock3D
						key={node.id}
						node={node}
						isHovered={hoveredNodeId === node.id}
						isSelected={selectedNodeId === node.id}
						isDimmed={isDimmed}
						onHoverChange={setHoveredNodeId}
						onSelect={setSelectedNodeId}
					/>
				);
			})}

			<CameraRig />
		</Canvas>
	);
}
