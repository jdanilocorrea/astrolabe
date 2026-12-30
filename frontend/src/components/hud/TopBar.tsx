import { RefreshCw, Zap } from "lucide-react";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import { getEffectiveStatus } from "../../utils/blastRadius";

export function TopBar() {
	const topology = useAstrolabeStore((s) => s.topology);
	const dataSource = useAstrolabeStore((s) => s.dataSource);
	const refreshing = useAstrolabeStore((s) => s.refreshing);
	const blastImpacts = useAstrolabeStore((s) => s.blastImpacts);
	const refreshTopology = useAstrolabeStore((s) => s.refreshTopology);
	const openSecurityDrawer = useAstrolabeStore((s) => s.openSecurityDrawer);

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
			<div className="cyber-topbar pointer-events-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-xl px-4 py-2">
				<div className="flex min-w-0 items-center gap-2.5">
					<Zap className="h-4.5 w-4.5 shrink-0 text-yellow-300 drop-shadow-[0_0_8px_rgba(255,232,102,0.85)]" />
					<h1 className="cyber-title-glow truncate text-xs font-bold tracking-[0.18em] whitespace-nowrap uppercase sm:text-sm">
						{topology?.meta.title ?? "ASTROLABE // DEVSECOPS & AIOPS"}
					</h1>
					{dataSource && (
						<button
							type="button"
							onClick={() => openSecurityDrawer("secops")}
							className={`hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider whitespace-nowrap uppercase transition focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none sm:inline-flex ${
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
									isLive
										? "animate-pulse bg-emerald-400 motion-reduce:animate-none"
										: "bg-cyan-300"
								}`}
							/>
							<span>{isLive ? "LIVE OPS" : "STATIC"}</span>
						</button>
					)}

					{isLive && (
						<button
							type="button"
							onClick={() => void refreshTopology()}
							disabled={refreshing}
							className="flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-950/55 px-2 py-0.5 text-[10px] font-semibold tracking-wider whitespace-nowrap text-emerald-200 transition hover:bg-emerald-900/60 focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
							title="Atualizar telemetria Live Ops agora"
							aria-label="Atualizar telemetria Live Ops"
						>
							<RefreshCw
								className={`h-3 w-3 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
							/>
							<span className="hidden md:inline">REFRESH</span>
						</button>
					)}
				</div>

				<div className="hidden shrink-0 items-center gap-2 text-[11px] font-semibold whitespace-nowrap md:flex">
					<span className="flex items-center gap-1.5 rounded border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" />
						{counts.healthy} OK
					</span>
					<span className="flex items-center gap-1.5 rounded border border-yellow-300/40 bg-yellow-400/10 px-2 py-0.5 text-yellow-200">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-yellow-300 motion-reduce:animate-none" />
						{counts.building} BUILD
					</span>
					<span className="flex items-center gap-1.5 rounded border border-rose-400/50 bg-rose-500/15 px-2 py-0.5 text-rose-200">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400 motion-reduce:animate-none" />
						{counts.error} ERR
					</span>
				</div>
			</div>
		</header>
	);
}
