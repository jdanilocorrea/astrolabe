import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ServiceNode } from "../../types/topology";
import { STATUS_THEME } from "./statusTheme";

interface ServiceBlock3DProps {
	node: ServiceNode;
	isHovered: boolean;
	isSelected: boolean;
	isDimmed: boolean;
	onHoverChange: (nodeId: string | null) => void;
	onSelect: (nodeId: string) => void;
}

export function ServiceBlock3D({
	node,
	isHovered,
	isSelected,
	isDimmed,
	onHoverChange,
	onSelect,
}: ServiceBlock3DProps) {
	const theme = STATUS_THEME[node.status];
	const groupRef = useRef<THREE.Group | null>(null);
	const borderMatRef = useRef<THREE.LineBasicMaterial | null>(null);
	const auraMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
	const padMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

	const { coreGeo, edgesGeo, auraGeo } = useMemo(() => {
		const base = new THREE.BoxGeometry(1.7, 0.85, 1.7);
		const edges = new THREE.EdgesGeometry(base);
		const aura = new THREE.BoxGeometry(1.82, 0.94, 1.82);
		return { coreGeo: base, edgesGeo: edges, auraGeo: aura };
	}, []);

	useEffect(() => {
		return () => {
			coreGeo.dispose();
			edgesGeo.dispose();
			auraGeo.dispose();
		};
	}, [coreGeo, edgesGeo, auraGeo]);

	useFrame(({ clock }) => {
		const t = clock.getElapsedTime();
		const wave =
			0.5 + 0.5 * Math.sin(t * theme.pulseSpeed + node.position[0] * 0.7);
		const dimFactor = isDimmed ? 0.25 : 1.0;

		if (borderMatRef.current) {
			const targetOpacity =
				isHovered || isSelected
					? 1.0
					: theme.minOpacity + wave * (theme.maxOpacity - theme.minOpacity);
			borderMatRef.current.opacity = targetOpacity * dimFactor;
		}

		if (auraMatRef.current) {
			const baseAura = isHovered || isSelected ? 0.28 : 0.08 + wave * 0.16;
			auraMatRef.current.opacity = baseAura * dimFactor;
		}

		if (padMatRef.current) {
			padMatRef.current.opacity = (0.14 + wave * 0.24) * dimFactor;
		}

		if (groupRef.current) {
			const targetY = isHovered || isSelected ? 0.62 : 0.48 + wave * 0.04;
			groupRef.current.position.y = THREE.MathUtils.lerp(
				groupRef.current.position.y,
				targetY,
				0.14,
			);
		}
	});

	const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
		event.stopPropagation();
		document.body.style.cursor = "pointer";
		onHoverChange(node.id);
	};

	const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
		event.stopPropagation();
		document.body.style.cursor = "auto";
		onHoverChange(null);
	};

	const handleClick = (event: ThreeEvent<MouseEvent>) => {
		event.stopPropagation();
		onSelect(node.id);
	};

	return (
		<group position={[node.position[0], 0, node.position[2]]}>
			{/* Underglow pulsante projetado na malha quadriculada */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
				<ringGeometry args={[1.05, 1.32, 4]} />
				<meshBasicMaterial
					ref={padMatRef}
					color={theme.glowHex}
					transparent
					opacity={0.28}
					blending={THREE.AdditiveBlending}
					depthWrite={false}
				/>
			</mesh>

			{/* Bloco 3D do servico com borda neon pulsante */}
			<group ref={groupRef} position={[0, 0.48, 0]}>
				{/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js WebGL mesh primitive */}
				<mesh
					geometry={coreGeo}
					onPointerOver={handlePointerOver}
					onPointerOut={handlePointerOut}
					onClick={handleClick}
				>
					<meshStandardMaterial
						color={isDimmed ? "#09101f" : "#0b1529"}
						emissive={theme.coreTintHex}
						emissiveIntensity={isHovered || isSelected ? 1.15 : 0.55}
						metalness={0.55}
						roughness={0.28}
						transparent
						opacity={isDimmed ? 0.45 : 0.92}
					/>
				</mesh>

				{/* Borda luminosa pulsante */}
				<lineSegments geometry={edgesGeo}>
					<lineBasicMaterial
						ref={borderMatRef}
						color={theme.borderHex}
						transparent
						opacity={0.95}
					/>
				</lineSegments>

				{/* Halo neon aditivo */}
				<mesh geometry={auraGeo}>
					<meshBasicMaterial
						ref={auraMatRef}
						color={theme.glowHex}
						transparent
						opacity={0.18}
						blending={THREE.AdditiveBlending}
						depthWrite={false}
					/>
				</mesh>

				{/* Rotulo persistente do servico (estilo grafo Obsidian) */}
				<Html center position={[0, -0.72, 0]} style={{ pointerEvents: "none" }}>
					<div
						className={`whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium tracking-wide transition-opacity ${
							isDimmed
								? "bg-[#050914]/50 text-slate-500 opacity-45"
								: "bg-[#050914]/85 text-cyan-100 ring-1 ring-cyan-400/25"
						}`}
					>
						{node.name}
					</div>
				</Html>

				{/* Tooltip completo ao passar o mouse (Hover) */}
				{isHovered && (
					<Html
						center
						position={[0, 1.35, 0]}
						zIndexRange={[100, 0]}
						style={{ pointerEvents: "none" }}
					>
						<div className="cyber-panel w-72 rounded-lg p-3 text-left text-xs text-cyan-50">
							<div className="mb-2 flex items-center justify-between gap-2 border-b border-cyan-400/25 pb-1.5">
								<span className="font-bold tracking-wide text-cyan-300">
									{node.name}
								</span>
								<span
									className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${theme.badgeClass}`}
								>
									{theme.label}
								</span>
							</div>

							<dl className="space-y-1 text-[11px]">
								<div className="flex justify-between gap-2">
									<dt className="text-slate-400">Host:</dt>
									<dd className="truncate font-medium text-cyan-100">
										{node.host}
									</dd>
								</div>
								<div className="flex justify-between gap-2">
									<dt className="text-slate-400">Cloud / Máquina:</dt>
									<dd className="truncate font-medium text-cyan-100">
										{node.cloud}
									</dd>
								</div>
								<div className="flex justify-between gap-2">
									<dt className="text-slate-400">Namespace:</dt>
									<dd className="truncate font-medium text-fuchsia-300">
										{node.namespace}
									</dd>
								</div>
								<div className="flex justify-between gap-2 pt-1">
									<dt className="text-slate-400">Docs:</dt>
									<dd className="truncate font-semibold text-cyan-300 underline decoration-cyan-400/60">
										{node.doc_path}
									</dd>
								</div>
							</dl>

							<p className="mt-2 border-t border-cyan-400/20 pt-1.5 text-[10px] text-cyan-300/75">
								Clique no bloco para fixar detalhes e abrir a documentação
							</p>
						</div>
					</Html>
				)}
			</group>
		</group>
	);
}
