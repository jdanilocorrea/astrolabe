import { Html, Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type {
	ServiceEdge,
	ServiceNode,
	ServiceStatus,
} from "../../types/topology";

interface ConnectionBeamProps {
	edge: ServiceEdge;
	sourceNode: ServiceNode;
	targetNode: ServiceNode;
	sourceStatus: ServiceStatus;
	targetStatus: ServiceStatus;
	isHighlighted: boolean;
	isDimmed: boolean;
}

export function ConnectionBeam({
	edge,
	sourceNode,
	targetNode,
	sourceStatus,
	targetStatus,
	isHighlighted,
	isDimmed,
}: ConnectionBeamProps) {
	const forwardPulseRef = useRef<THREE.Mesh | null>(null);
	const reversePulseRef = useRef<THREE.Mesh | null>(null);

	const { start, end, midpoint, linePoints, beamColor, speed } = useMemo(() => {
		const s = new THREE.Vector3(
			sourceNode.position[0],
			0.42,
			sourceNode.position[2],
		);
		const e = new THREE.Vector3(
			targetNode.position[0],
			0.42,
			targetNode.position[2],
		);
		const mid = new THREE.Vector3().lerpVectors(s, e, 0.5);

		const hasError = sourceStatus === "error" || targetStatus === "error";
		const hasBuilding =
			sourceStatus === "building" || targetStatus === "building";

		let color = "#00e5ff";
		if (hasError) color = "#ff3b6b";
		else if (hasBuilding) color = "#ffe45e";
		else if (edge.critical) color = "#3dff9c";

		return {
			start: s,
			end: e,
			midpoint: mid,
			linePoints: [
				[s.x, s.y, s.z] as [number, number, number],
				[e.x, e.y, e.z] as [number, number, number],
			],
			beamColor: color,
			speed: hasError ? 0.16 : edge.critical ? 0.52 : 0.35,
		};
	}, [edge.critical, sourceNode, targetNode, sourceStatus, targetStatus]);

	useFrame(({ clock }) => {
		const phase = (clock.getElapsedTime() * speed) % 1;
		if (forwardPulseRef.current) {
			forwardPulseRef.current.position.lerpVectors(start, end, phase);
		}
		if (reversePulseRef.current) {
			reversePulseRef.current.position.lerpVectors(
				end,
				start,
				(phase + 0.5) % 1,
			);
		}
	});

	const lineOpacity = isDimmed ? 0.08 : isHighlighted ? 0.95 : 0.44;

	return (
		<group>
			<Line
				points={linePoints}
				color={beamColor}
				lineWidth={isHighlighted ? 2.4 : 1.25}
				transparent
				opacity={lineOpacity}
			/>

			{!isDimmed && (
				<mesh ref={forwardPulseRef}>
					<sphereGeometry args={[isHighlighted ? 0.11 : 0.08, 12, 12]} />
					<meshBasicMaterial color={beamColor} />
				</mesh>
			)}

			{!isDimmed && edge.direction === "bidirectional" && (
				<mesh ref={reversePulseRef}>
					<sphereGeometry args={[isHighlighted ? 0.1 : 0.075, 12, 12]} />
					<meshBasicMaterial color="#ff4d94" />
				</mesh>
			)}

			{isHighlighted && !isDimmed && (
				<Html
					center
					position={[midpoint.x, 0.98, midpoint.z]}
					zIndexRange={[30, 15]}
					style={{ pointerEvents: "none" }}
				>
					<div className="rounded border border-cyan-400/55 bg-[#050a18]/95 px-1.5 py-0.5 text-[9px] font-medium tracking-wide whitespace-nowrap text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.22)]">
						{edge.protocol}
					</div>
				</Html>
			)}
		</group>
	);
}
