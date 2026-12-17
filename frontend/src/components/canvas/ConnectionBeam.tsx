import { Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { ServiceEdge, ServiceNode } from "../../types/topology";

interface ConnectionBeamProps {
	edge: ServiceEdge;
	sourceNode: ServiceNode;
	targetNode: ServiceNode;
	isHighlighted: boolean;
	isDimmed: boolean;
}

export function ConnectionBeam({
	edge,
	sourceNode,
	targetNode,
	isHighlighted,
	isDimmed,
}: ConnectionBeamProps) {
	const forwardPulseRef = useRef<THREE.Mesh | null>(null);
	const reversePulseRef = useRef<THREE.Mesh | null>(null);

	const { start, end, linePoints, beamColor, speed } = useMemo(() => {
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

		const hasError =
			sourceNode.status === "error" || targetNode.status === "error";
		const hasBuilding =
			sourceNode.status === "building" || targetNode.status === "building";

		let color = "#00e5ff";
		if (hasError) color = "#ff3b6b";
		else if (hasBuilding) color = "#ffe45e";
		else if (edge.critical) color = "#3dff9c";

		return {
			start: s,
			end: e,
			linePoints: [
				[s.x, s.y, s.z] as [number, number, number],
				[e.x, e.y, e.z] as [number, number, number],
			],
			beamColor: color,
			speed: hasError ? 0.18 : edge.critical ? 0.52 : 0.35,
		};
	}, [edge.critical, sourceNode, targetNode]);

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

	const lineOpacity = isDimmed ? 0.1 : isHighlighted ? 0.95 : 0.42;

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
		</group>
	);
}
