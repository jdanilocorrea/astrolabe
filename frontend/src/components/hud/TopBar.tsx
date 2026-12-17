import { Box, Layers, RotateCcw, Zap } from "lucide-react";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import {
	computeBlastRadius,
	getEffectiveStatus,
} from "../../utils/blastRadius";

export function TopBar() {
	const topology = useAstrolabeStore((s) => s.topology);
	const dataSource = useAstrolabeStore((s) => s.dataSource);
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const toggleViewMode = useAstrolabeStore((s) => s.toggleViewMode);
	const resetCamera = useAstrolabeStore((s) => s.resetCamera);

	const counts = useMemo(() => {
		const acc = { healthy: 0, building: 0, error: 0 };
		if (!topology) return acc;
		const impacts = computeBlastRadius(
			topology.nodes,
			topology.edges,
			simulatedFailureNodeId,
		);
		for (const node of topology.nodes) {
			acc[getEffectiveStatus(node, impacts)] += 1;
		}
		return acc;
	}, [topology, simulatedFailureNodeId]);

	return (
		<header className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center px-4">
			<div className="cyber-topbar pointer-events-auto flex w-full max-w-6xl items-center justify-between gap-4 rounded-xl px-4 py-2.5">
				<div className="flex items-center gap-3">
					<Zap className="h-5 w-5 text-yellow-300 drop-shadow-[0_0_8px_rgba(255,232,102,0.85)]" />
					<h1 className="cyber-title-glow text-sm font-bold tracking-[0.22em] uppercase sm:text-base">
						{topology?.meta.title ?? "ASTROLABE // DEVSECOPS & AIOPS"}
					</h1>
					{dataSource && (
						<span className="hidden rounded border border-cyan-400/40 bg-cyan-400/10 px-2 py-0.5 text-[10px] tracking-widest text-cyan-200 uppercase md:inline-block">
							{dataSource === "live-api"
								? "LIVE CONTROL PLANE"
								: "STATIC SNAPSHOT"}
						</span>
					)}
				</div>

				<div className="flex items-center gap-2 sm:gap-3">
					<div className="hidden items-center gap-2 text-[11px] lg:flex">
						<span className="flex items-center gap-1.5 rounded border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
							<span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
							{counts.healthy} OK
						</span>
						<span className="flex items-center gap-1.5 rounded border border-yellow-300/40 bg-yellow-400/10 px-2 py-0.5 text-yellow-200">
							<span className="h-2 w-2 animate-pulse rounded-full bg-yellow-300" />
							{counts.building} BUILD
						</span>
						<span className="flex items-center gap-1.5 rounded border border-rose-400/50 bg-rose-500/15 px-2 py-0.5 text-rose-200">
							<span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
							{counts.error} ERR
						</span>
					</div>

					<button
						type="button"
						onClick={toggleViewMode}
						className="flex items-center gap-1.5 rounded-lg border border-cyan-400/65 bg-cyan-950/60 px-3 py-1.5 text-xs font-semibold tracking-wider text-cyan-200 transition hover:bg-cyan-900/70"
						title="Alternar visualização 3D / 2D"
					>
						{viewMode === "3d" ? (
							<Layers className="h-3.5 w-3.5" />
						) : (
							<Box className="h-3.5 w-3.5" />
						)}
						<span>{viewMode === "3d" ? "2D" : "3D"}</span>
					</button>

					<button
						type="button"
						onClick={resetCamera}
						className="cyber-magenta-btn flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
						title="Resetar câmera e seleção"
					>
						<RotateCcw className="h-3.5 w-3.5" />
						<span className="hidden sm:inline">RESET</span>
					</button>
				</div>
			</div>
		</header>
	);
}
