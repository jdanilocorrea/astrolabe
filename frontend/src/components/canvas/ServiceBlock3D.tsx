import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type {
	ServiceNode,
	ServiceStatus,
	ViewMode,
} from "../../types/topology";
import type { BlastImpact } from "../../utils/blastRadius";
import { STATUS_THEME } from "../../utils/statusTheme";

interface ServiceBlock3DProps {
	node: ServiceNode;
	effectiveStatus: ServiceStatus;
	blastImpact?: BlastImpact;
	viewMode: ViewMode;
	isHovered: boolean;
	isSelected: boolean;
	isDimmed: boolean;
	showTooltip: boolean;
	onHoverChange: (nodeId: string | null) => void;
	onSelect: (nodeId: string) => void;
}

export function ServiceBlock3D({
	node,
	effectiveStatus,
	blastImpact,
	viewMode,
	isHovered,
	isSelected,
	isDimmed,
	showTooltip,
	onHoverChange,
	onSelect,
}: ServiceBlock3DProps) {
	const theme = STATUS_THEME[effectiveStatus];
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
			document.body.style.cursor = "auto";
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

	const labelPosition: [number, number, number] =
		viewMode === "2d" ? [0, 0.15, 1.18] : [0, -0.74, 0];

	return (
		<group position={[node.position[0], 0, node.position[2]]}>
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
						opacity={isDimmed ? 0.42 : 0.92}
					/>
				</mesh>

				<lineSegments geometry={edgesGeo}>
					<lineBasicMaterial
						ref={borderMatRef}
						color={theme.borderHex}
						transparent
						opacity={0.95}
					/>
				</lineSegments>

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

				{/* Rotulo persistente com zIndex abaixo do tooltip */}
				<Html
					center
					position={labelPosition}
					zIndexRange={[20, 0]}
					style={{ pointerEvents: "none" }}
				>
					<div
						className={`whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium tracking-wide transition-opacity ${
							isDimmed
								? "bg-[#050914]/65 text-slate-300/60"
								: "bg-[#050914]/90 text-cyan-100 ring-1 ring-cyan-400/30"
						}`}
					>
						{node.name}
					</div>
				</Html>

				{/* Tooltip de Hover no topo da pilha (sem vazamento de rotulos de fundo) */}
				{showTooltip && (
					<Html
						center
						position={[0, 1.45, 0]}
						zIndexRange={[1000, 500]}
						style={{ pointerEvents: "none" }}
					>
						<div className="cyber-tooltip w-76 rounded-lg p-3 text-left text-xs text-cyan-50">
							<div className="mb-2 flex items-center justify-between gap-2 border-b border-cyan-400/30 pb-1.5">
								<span className="font-bold tracking-wide text-cyan-300">
									{node.name}
								</span>
								<span
									className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${theme.badgeClass}`}
								>
									{blastImpact ? `${theme.label} · SIM` : theme.label}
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

							{blastImpact && (
								<p className="mt-2 rounded border border-rose-400/40 bg-rose-950/50 px-2 py-1 text-[10px] text-rose-200">
									{blastImpact.severity === "origin"
										? "Simulação de queda ativa neste serviço."
										: `Impacto ${blastImpact.severity === "critical" ? "crítico" : "parcial"} propagado via ${blastImpact.causedBy}.`}
								</p>
							)}

							<p className="mt-2 border-t border-cyan-400/20 pt-1.5 text-[10px] text-cyan-300/80">
								Clique para inspecionar, simular queda ou abrir o Markdown
								inline
							</p>
						</div>
					</Html>
				)}
			</group>
		</group>
	);
}
