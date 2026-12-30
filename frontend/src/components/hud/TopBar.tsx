import {
	Box,
	Compass,
	Layers,
	RefreshCw,
	RotateCcw,
	ShieldCheck,
	Zap,
} from "lucide-react";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import { getEffectiveStatus } from "../../utils/blastRadius";

export function TopBar() {
	const topology = useAstrolabeStore((s) => s.topology);
	const dataSource = useAstrolabeStore((s) => s.dataSource);
	const refreshing = useAstrolabeStore((s) => s.refreshing);
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const securityDrawerOpen = useAstrolabeStore((s) => s.securityDrawerOpen);
	const tourStepIndex = useAstrolabeStore((s) => s.tourStepIndex);
	const blastImpacts = useAstrolabeStore((s) => s.blastImpacts);
	const refreshTopology = useAstrolabeStore((s) => s.refreshTopology);
	const openSecurityDrawer = useAstrolabeStore((s) => s.openSecurityDrawer);
	const toggleSecurityDrawer = useAstrolabeStore((s) => s.toggleSecurityDrawer);
	const startTour = useAstrolabeStore((s) => s.startTour);
	const stopTour = useAstrolabeStore((s) => s.stopTour);
	const toggleViewMode = useAstrolabeStore((s) => s.toggleViewMode);
	const resetCamera = useAstrolabeStore((s) => s.resetCamera);

	const counts = useMemo(() => {
		const acc = { healthy: 0, building: 0, error: 0 };
		if (!topology) return acc;
		for (const node of topology.nodes) {
			acc[getEffectiveStatus(node, blastImpacts)] += 1;
		}
		return acc;
	}, [topology, blastImpacts]);

	const isLive = dataSource === "live-api";

	return (
		<header className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center px-4">
			<div className="cyber-topbar pointer-events-auto flex w-full max-w-6xl items-center justify-between gap-2.5 rounded-xl px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2.5">
					<Zap className="h-4.5 w-4.5 shrink-0 text-yellow-300 drop-shadow-[0_0_8px_rgba(255,232,102,0.85)]" />
					<h1 className="cyber-title-glow truncate text-xs font-bold tracking-[0.16em] whitespace-nowrap uppercase sm:text-sm">
						{topology?.meta.title ?? "ASTROLABE // DEVSECOPS & AIOPS"}
					</h1>
					{dataSource && (
						<button
							type="button"
							onClick={() => openSecurityDrawer("secops")}
							className={`hidden shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider whitespace-nowrap uppercase transition md:inline-flex ${
								isLive
									? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
									: "border-cyan-400/40 bg-cyan-400/10 text-cyan-200 hover:border-cyan-300/70 hover:bg-cyan-400/20"
							}`}
							title={
								isLive
									? "Modo Live Control Plane: telemetria em tempo real via FastAPI + VictoriaMetrics. Clique para ver a arquitetura DevSecOps."
									: "Modo Static Snapshot (GitHub Pages): snapshot público sanitizado sem probe_url. Clique para ver a arquitetura Dual-Mode."
							}
						>
							<span
								className={`h-1.5 w-1.5 rounded-full ${
									isLive ? "animate-pulse bg-emerald-400" : "bg-cyan-300"
								}`}
							/>
							<span>{isLive ? "LIVE OPS" : "STATIC"}</span>
						</button>
					)}
				</div>

				<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
					<div className="hidden items-center gap-1.5 text-[10px] font-semibold whitespace-nowrap xl:flex">
						<span className="flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
							{counts.healthy} OK
						</span>
						<span className="flex items-center gap-1 rounded border border-yellow-300/40 bg-yellow-400/10 px-1.5 py-0.5 text-yellow-200">
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-yellow-300" />
							{counts.building} BUILD
						</span>
						<span className="flex items-center gap-1 rounded border border-rose-400/50 bg-rose-500/15 px-1.5 py-0.5 text-rose-200">
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
							{counts.error} ERR
						</span>
					</div>

					<button
						type="button"
						onClick={() => (tourStepIndex !== null ? stopTour() : startTour())}
						aria-pressed={tourStepIndex !== null}
						className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap transition ${
							tourStepIndex !== null
								? "border-fuchsia-300 bg-fuchsia-500/25 text-fuchsia-100 shadow-[0_0_14px_rgba(255,31,122,0.35)]"
								: "border-fuchsia-400/55 bg-fuchsia-950/45 text-fuchsia-200 hover:bg-fuchsia-900/55"
						}`}
						title="Tour guiado interativo pela arquitetura (4 cenas)"
					>
						<Compass className="h-3.5 w-3.5" />
						<span className="hidden sm:inline">TOUR</span>
					</button>

					<button
						type="button"
						onClick={toggleSecurityDrawer}
						aria-expanded={securityDrawerOpen}
						className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap transition ${
							securityDrawerOpen
								? "border-emerald-300 bg-emerald-500/25 text-emerald-100 shadow-[0_0_14px_rgba(77,255,158,0.35)]"
								: "border-emerald-400/55 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60"
						}`}
						title="Governança DevSecOps, Supply Chain & FinOps"
					>
						<ShieldCheck className="h-3.5 w-3.5" />
						<span className="hidden sm:inline">SECOPS</span>
					</button>

					{isLive && (
						<button
							type="button"
							onClick={() => void refreshTopology()}
							disabled={refreshing}
							className="flex items-center gap-1.5 rounded-lg border border-emerald-400/55 bg-emerald-950/50 px-2.5 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap text-emerald-200 transition hover:bg-emerald-900/60 disabled:cursor-wait disabled:opacity-70"
							title="Atualizar telemetria Live Ops agora"
							aria-label="Atualizar telemetria Live Ops"
						>
							<RefreshCw
								className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
							/>
							<span className="hidden md:inline">REFRESH</span>
						</button>
					)}

					<button
						type="button"
						onClick={toggleViewMode}
						className="flex items-center gap-1.5 rounded-lg border border-cyan-400/65 bg-cyan-950/60 px-2.5 py-1.5 text-xs font-semibold tracking-wider whitespace-nowrap text-cyan-200 transition hover:bg-cyan-900/70"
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
						className="cyber-magenta-btn flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition"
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
