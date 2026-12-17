import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useRef } from "react";
import * as THREE from "three";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

const CAMERA_3D = new THREE.Vector3(12, 10.5, 14.5);
const CAMERA_2D = new THREE.Vector3(0, 23, 0.02);
const ORIGIN = new THREE.Vector3(0, 0, 0);

export function CameraRig() {
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const cameraResetTick = useAstrolabeStore((s) => s.cameraResetTick);
	const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
	const isTransitioning = useRef(true);
	const desiredPos = useRef(CAMERA_3D.clone());
	const { camera } = useThree();

	useEffect(() => {
		void cameraResetTick;
		desiredPos.current.copy(viewMode === "3d" ? CAMERA_3D : CAMERA_2D);
		isTransitioning.current = true;
	}, [viewMode, cameraResetTick]);

	useFrame((_, delta) => {
		if (!isTransitioning.current) return;

		const alpha = Math.min(1, delta * 5.5);
		camera.position.lerp(desiredPos.current, alpha);

		if (controlsRef.current) {
			controlsRef.current.target.lerp(ORIGIN, alpha);
			controlsRef.current.update();
		}

		if (camera.position.distanceTo(desiredPos.current) < 0.08) {
			camera.position.copy(desiredPos.current);
			if (controlsRef.current) {
				controlsRef.current.target.copy(ORIGIN);
				controlsRef.current.update();
			}
			isTransitioning.current = false;
		}
	});

	return (
		<OrbitControls
			ref={controlsRef}
			makeDefault
			enableDamping
			dampingFactor={0.08}
			enableRotate={viewMode === "3d"}
			enablePan
			enableZoom
			minDistance={6}
			maxDistance={38}
			maxPolarAngle={viewMode === "3d" ? Math.PI / 2.12 : 0.02}
			onStart={() => {
				isTransitioning.current = false;
			}}
		/>
	);
}
