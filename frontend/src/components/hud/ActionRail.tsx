import {
	Box,
	Coins,
	Compass,
	Layers,
	RotateCcw,
	ShieldCheck,
} from "lucide-react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

const RAIL_BTN_BASE =
	"flex h-9 w-9 items-center justify-center gap-2 rounded-lg border text-[11px] font-semibold tracking-wider whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none motion-reduce:transition-none sm:w-[6.35rem] sm:justify-start sm:px-2.5";

export function ActionRail() {
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const profileDrawerOpen = useAstrolabeStore((s) => s.profileDrawerOpen);
	const securityDrawerOpen = useAstrolabeStore((s) => s.securityDrawerOpen);
	const governanceTab = useAstrolabeStore((s) => s.governanceTab);
	const searchOpen = useAstrolabeStore((s) => s.searchOpen);
	const tourStepIndex = useAstrolabeStore((s) => s.tourStepIndex);

	const startTour = useAstrolabeStore((s) => s.startTour);
	const stopTour = useAstrolabeStore((s) => s.stopTour);
	const toggleSecurityDrawer = useAstrolabeStore((s) => s.toggleSecurityDrawer);
	const toggleViewMode = useAstrolabeStore((s) => s.toggleViewMode);
	const resetCamera = useAstrolabeStore((s) => s.resetCamera);

	const isTourActive = tourStepIndex !== null;
	const isSecOpsActive = securityDrawerOpen && governanceTab === "secops";
	const isFinOpsActive = securityDrawerOpen && governanceTab === "finops";
	const hasSelectionCard =
		selectedNodeId !== null && !docDrawerOpen && !isTourActive;

	// Oculta suavemente a rail quando um drawer/modal ocupa a borda ou cobre o canvas
	const isHidden =
		docDrawerOpen || securityDrawerOpen || profileDrawerOpen || searchOpen;
	const tabIdx = isHidden ? -1 : 0;

	return (
		<nav
			aria-label="Controles principais da topologia"
			aria-hidden={isHidden}
			className={`fixed right-2.5 z-30 transition-all duration-200 motion-reduce:transition-none sm:right-4 ${
				hasSelectionCard
					? "top-[8.25rem]"
					: "top-[9.25rem] sm:top-1/2 sm:-translate-y-1/2"
			} ${
				isHidden
					? "pointer-events-none translate-x-24 opacity-0"
					: "pointer-events-auto translate-x-0 opacity-100"
			}`}
		>
			<div className="cyber-panel flex flex-col gap-1.5 rounded-xl p-1.5">
				<button
					type="button"
					tabIndex={tabIdx}
					onClick={() => (isTourActive ? stopTour() : startTour())}
					aria-pressed={isTourActive}
					aria-label="Tour guiado interativo pela arquitetura"
					title="Tour guiado interativo pela arquitetura (4 cenas)"
					className={`${RAIL_BTN_BASE} ${
						isTourActive
							? "border-fuchsia-300 bg-fuchsia-500/25 text-fuchsia-100 shadow-[0_0_14px_rgba(255,31,122,0.38)]"
							: "border-fuchsia-400/55 bg-fuchsia-950/45 text-fuchsia-200 hover:border-fuchsia-300/80 hover:bg-fuchsia-900/55 hover:shadow-[0_0_12px_rgba(255,31,122,0.28)]"
					}`}
				>
					<Compass className="h-3.5 w-3.5 shrink-0" />
					<span className="hidden sm:inline">TOUR</span>
				</button>

				<button
					type="button"
					tabIndex={tabIdx}
					onClick={() => toggleSecurityDrawer("secops")}
					aria-expanded={isSecOpsActive}
					aria-label="Abrir postura DevSecOps e Supply Chain"
					title="Postura DevSecOps & Supply Chain verificável"
					className={`${RAIL_BTN_BASE} ${
						isSecOpsActive
							? "border-emerald-300 bg-emerald-500/25 text-emerald-100 shadow-[0_0_14px_rgba(77,255,158,0.38)]"
							: "border-emerald-400/55 bg-emerald-950/45 text-emerald-200 hover:border-emerald-300/80 hover:bg-emerald-900/55 hover:shadow-[0_0_12px_rgba(77,255,158,0.28)]"
					}`}
				>
					<ShieldCheck className="h-3.5 w-3.5 shrink-0" />
					<span className="hidden sm:inline">SECOPS</span>
				</button>

				<button
					type="button"
					tabIndex={tabIdx}
					onClick={() => toggleSecurityDrawer("finops")}
					aria-expanded={isFinOpsActive}
					aria-label="Abrir painel FinOps e orçamento de recursos"
					title="FinOps & Resource Footprint (Quadlets vs. Cloud)"
					className={`${RAIL_BTN_BASE} ${
						isFinOpsActive
							? "border-amber-300 bg-amber-400/25 text-amber-100 shadow-[0_0_14px_rgba(255,232,102,0.38)]"
							: "border-amber-300/55 bg-amber-950/40 text-amber-200 hover:border-amber-200/80 hover:bg-amber-900/50 hover:shadow-[0_0_12px_rgba(255,232,102,0.26)]"
					}`}
				>
					<Coins className="h-3.5 w-3.5 shrink-0" />
					<span className="hidden sm:inline">FINOPS</span>
				</button>

				<button
					type="button"
					tabIndex={tabIdx}
					onClick={toggleViewMode}
					aria-pressed={viewMode === "2d"}
					aria-label={
						viewMode === "3d"
							? "Alternar visualização para modo 2D"
							: "Alternar visualização para modo 3D"
					}
					title={
						viewMode === "3d"
							? "Alternar para visão superior 2D"
							: "Alternar para visão orbital 3D"
					}
					className={`${RAIL_BTN_BASE} border-cyan-400/60 bg-cyan-950/55 text-cyan-200 hover:border-cyan-300/90 hover:bg-cyan-900/65 hover:shadow-[0_0_12px_rgba(0,240,255,0.28)]`}
				>
					{viewMode === "3d" ? (
						<Layers className="h-3.5 w-3.5 shrink-0" />
					) : (
						<Box className="h-3.5 w-3.5 shrink-0" />
					)}
					<span className="hidden sm:inline">
						{viewMode === "3d" ? "2D" : "3D"}
					</span>
				</button>

				<hr className="my-0.5 border-cyan-400/20" />

				<button
					type="button"
					tabIndex={tabIdx}
					onClick={resetCamera}
					aria-label="Resetar câmera e seleção"
					title="Resetar câmera, seleção e tour"
					className={`${RAIL_BTN_BASE} cyber-magenta-btn`}
				>
					<RotateCcw className="h-3.5 w-3.5 shrink-0" />
					<span className="hidden sm:inline">RESET</span>
				</button>
			</div>
		</nav>
	);
}
