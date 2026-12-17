import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useRef } from "react";
import * as THREE from "three";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

const DEFAULT_TARGET = new THREE.Vector3(1.2, 0, 0.2);
const CAMERA_3D = new THREE.Vector3(12.2, 11.2, 16.0);
const CAMERA_2D = new THREE.Vector3(1.2, 24.5, 0.22);

export function CameraRig() {
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const cameraFocusPoint = useAstrolabeStore((s) => s.cameraFocusPoint);
	const cameraMoveTick = useAstrolabeStore((s) => s.cameraMoveTick);
	const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
	const isTransitioning = useRef(true);
	const desiredPos = useRef(CAMERA_3D.clone());
	const desiredTarget = useRef(DEFAULT_TARGET.clone());
	const { camera } = useThree();

	useEffect(() => {
		void cameraMoveTick;
		if (cameraFocusPoint) {
			const [fx, , fz] = cameraFocusPoint;
			desiredTarget.current.set(fx, 0.4, fz);
			if (viewMode === "3d") {
				desiredPos.current.set(fx + 5.8, 5.6, fz + 7.2);
			} else {
				desiredPos.current.set(fx, 14.5, fz + 0.02);
			}
		} else {
			desiredTarget.current.copy(DEFAULT_TARGET);
			desiredPos.current.copy(viewMode === "3d" ? CAMERA_3D : CAMERA_2D);
		}
		isTransitioning.current = true;
	}, [viewMode, cameraFocusPoint, cameraMoveTick]);

	useFrame((_, delta) => {
		if (!isTransitioning.current) return;

		const alpha = Math.min(1, delta * 5.2);
		camera.position.lerp(desiredPos.current, alpha);

		if (controlsRef.current) {
			controlsRef.current.target.lerp(desiredTarget.current, alpha);
			controlsRef.current.update();
		}

		const posDone = camera.position.distanceTo(desiredPos.current) < 0.08;
		const tgtDone =
			!controlsRef.current ||
			controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08;

		if (posDone && tgtDone) {
			camera.position.copy(desiredPos.current);
			if (controlsRef.current) {
				controlsRef.current.target.copy(desiredTarget.current);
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
			minDistance={5}
			maxDistance={40}
			maxPolarAngle={viewMode === "3d" ? Math.PI / 2.12 : 0.02}
			onStart={() => {
				isTransitioning.current = false;
			}}
		/>
	);
}
