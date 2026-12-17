import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import type { ServiceNode } from "../../types/topology";
import {
	computeBlastRadius,
	getEffectiveStatus,
} from "../../utils/blastRadius";
import { CameraRig } from "./CameraRig";
import { ConnectionBeam } from "./ConnectionBeam";
import { NamespaceZones } from "./NamespaceZones";
import { ServiceBlock3D } from "./ServiceBlock3D";

export function AstrolabeScene() {
	const topology = useAstrolabeStore((s) => s.topology);
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const hoveredNodeId = useAstrolabeStore((s) => s.hoveredNodeId);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const searchOpen = useAstrolabeStore((s) => s.searchOpen);
	const statusFilters = useAstrolabeStore((s) => s.statusFilters);
	const namespaceFilter = useAstrolabeStore((s) => s.namespaceFilter);
	const cloudFilter = useAstrolabeStore((s) => s.cloudFilter);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const setHoveredNodeId = useAstrolabeStore((s) => s.setHoveredNodeId);
	const setSelectedNodeId = useAstrolabeStore((s) => s.setSelectedNodeId);

	const activeFocusId = hoveredNodeId ?? selectedNodeId;
	const hasActiveFilter =
		statusFilters.length > 0 ||
		namespaceFilter !== null ||
		cloudFilter !== null;

	const { nodeMap, connectedNodeIds, filteredNodeIds, blastImpacts } =
		useMemo(() => {
			const map = new Map<string, ServiceNode>();
			const neighbors = new Set<string>();
			const matching = new Set<string>();

			if (!topology) {
				return {
					nodeMap: map,
					connectedNodeIds: neighbors,
					filteredNodeIds: matching,
					blastImpacts: new Map(),
				};
			}

			const impacts = computeBlastRadius(
				topology.nodes,
				topology.edges,
				simulatedFailureNodeId,
			);

			for (const node of topology.nodes) {
				map.set(node.id, node);
				const effStatus = getEffectiveStatus(node, impacts);

				const okStatus =
					statusFilters.length === 0 || statusFilters.includes(effStatus);
				const okNs =
					namespaceFilter === null || node.namespace === namespaceFilter;
				const okCloud = cloudFilter === null || node.cloud === cloudFilter;

				if (okStatus && okNs && okCloud) {
					matching.add(node.id);
				}
			}

			if (activeFocusId) {
				neighbors.add(activeFocusId);
				for (const edge of topology.edges) {
					if (edge.source === activeFocusId) neighbors.add(edge.target);
					if (edge.target === activeFocusId) neighbors.add(edge.source);
				}
			}

			return {
				nodeMap: map,
				connectedNodeIds: neighbors,
				filteredNodeIds: matching,
				blastImpacts: impacts,
			};
		}, [
			topology,
			activeFocusId,
			statusFilters,
			namespaceFilter,
			cloudFilter,
			simulatedFailureNodeId,
		]);

	return (
		<Canvas
			dpr={[1, 1.5]}
			camera={{ position: [12.2, 11.2, 16.0], fov: 44, near: 0.1, far: 140 }}
			onPointerMissed={() => setSelectedNodeId(null)}
		>
			<color attach="background" args={["#050914"]} />
			<fog attach="fog" args={["#050914", 26, 62]} />

			<ambientLight intensity={0.72} />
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

			<gridHelper args={[42, 42, "#00d9ff", "#0e2742"]} position={[0, 0, 0]} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
				<planeGeometry args={[90, 90]} />
				<meshBasicMaterial color="#040812" />
			</mesh>

			{topology && (
				<NamespaceZones
					nodes={topology.nodes}
					activeNamespace={namespaceFilter}
				/>
			)}

			{topology?.edges.map((edge) => {
				const sourceNode = nodeMap.get(edge.source);
				const targetNode = nodeMap.get(edge.target);
				if (!sourceNode || !targetNode) return null;

				const sourceStatus = getEffectiveStatus(sourceNode, blastImpacts);
				const targetStatus = getEffectiveStatus(targetNode, blastImpacts);

				const matchesFilter =
					!hasActiveFilter ||
					(filteredNodeIds.has(edge.source) &&
						filteredNodeIds.has(edge.target));
				const isHighlighted =
					activeFocusId !== null &&
					(edge.source === activeFocusId || edge.target === activeFocusId);
				const isDimmed =
					!matchesFilter || (activeFocusId !== null && !isHighlighted);

				return (
					<ConnectionBeam
						key={edge.id}
						edge={edge}
						sourceNode={sourceNode}
						targetNode={targetNode}
						sourceStatus={sourceStatus}
						targetStatus={targetStatus}
						isHighlighted={isHighlighted}
						isDimmed={isDimmed}
					/>
				);
			})}

			{topology?.nodes.map((node) => {
				const effectiveStatus = getEffectiveStatus(node, blastImpacts);
				const passesFilter = !hasActiveFilter || filteredNodeIds.has(node.id);
				const passesFocus =
					activeFocusId === null || connectedNodeIds.has(node.id);
				const isDimmed = !passesFilter || !passesFocus;

				return (
					<ServiceBlock3D
						key={node.id}
						node={node}
						effectiveStatus={effectiveStatus}
						blastImpact={blastImpacts.get(node.id)}
						viewMode={viewMode}
						isHovered={hoveredNodeId === node.id}
						isSelected={selectedNodeId === node.id}
						isDimmed={isDimmed}
						showTooltip={
							hoveredNodeId === node.id && !docDrawerOpen && !searchOpen
						}
						onHoverChange={setHoveredNodeId}
						onSelect={setSelectedNodeId}
					/>
				);
			})}

			<CameraRig />
		</Canvas>
	);
}
