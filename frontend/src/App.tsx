import { useEffect } from "react";
import { AstrolabeScene } from "./components/canvas/AstrolabeScene";
import { SceneErrorBoundary } from "./components/canvas/SceneErrorBoundary";
import { MarkdownDrawer } from "./components/docs/MarkdownDrawer";
import { ActionRail } from "./components/hud/ActionRail";
import { CommandPalette } from "./components/hud/CommandPalette";
import { FilterBar } from "./components/hud/FilterBar";
import { GuidedTourOverlay } from "./components/hud/GuidedTourOverlay";
import { ProfileBadge } from "./components/hud/ProfileBadge";
import { ProfileDrawer } from "./components/hud/ProfileDrawer";
import { SecurityDrawer } from "./components/hud/SecurityDrawer";
import { SelectionCard } from "./components/hud/SelectionCard";
import { TopBar } from "./components/hud/TopBar";
import { useAstrolabeStore } from "./store/useAstrolabeStore";

const LIVE_POLL_INTERVAL_MS = 15_000;

export function App() {
	const loadTopology = useAstrolabeStore((s) => s.loadTopology);
	const refreshTopology = useAstrolabeStore((s) => s.refreshTopology);
	const dataSource = useAstrolabeStore((s) => s.dataSource);
	const loading = useAstrolabeStore((s) => s.loading);
	const error = useAstrolabeStore((s) => s.error);
	const topology = useAstrolabeStore((s) => s.topology);
	const viewMode = useAstrolabeStore((s) => s.viewMode);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const drawerTab = useAstrolabeStore((s) => s.drawerTab);

	useEffect(() => {
		void loadTopology();
	}, [loadTopology]);

	// Polling leve em modo Live Ops (apenas com a aba visivel)
	useEffect(() => {
		if (dataSource !== "live-api") return;

		const intervalId = window.setInterval(() => {
			if (document.visibilityState === "visible") {
				void refreshTopology();
			}
		}, LIVE_POLL_INTERVAL_MS);

		return () => {
			window.clearInterval(intervalId);
		};
	}, [dataSource, refreshTopology]);

	// Sincroniza estado principal na URL (Deep-Linking para portfolio/curriculo)
	useEffect(() => {
		if (!topology) return;
		const params = new URLSearchParams();
		if (viewMode === "2d") params.set("view", "2d");
		if (selectedNodeId) params.set("node", selectedNodeId);
		if (docDrawerOpen && selectedNodeId) {
			params.set("doc", drawerTab === "aiops" ? "aiops" : "open");
		}
		const qs = params.toString();
		const nextUrl = qs
			? `${window.location.pathname}?${qs}`
			: window.location.pathname;
		window.history.replaceState(null, "", nextUrl);
	}, [topology, viewMode, selectedNodeId, docDrawerOpen, drawerTab]);

	return (
		<main className="relative h-screen w-screen overflow-hidden bg-[#050914]">
			<TopBar />
			<FilterBar />

			{loading && (
				<div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
					<div className="cyber-panel rounded-lg px-5 py-3 text-xs tracking-[0.2em] text-cyan-300 uppercase">
						Inicializando matriz 3D...
					</div>
				</div>
			)}

			{error && (
				<div className="fixed inset-0 z-20 flex items-center justify-center p-4">
					<div className="cyber-panel max-w-md rounded-xl border-rose-500/60 p-4 text-xs text-rose-200">
						<p className="font-bold uppercase">Erro ao carregar topologia</p>
						<p className="mt-1 text-slate-300">{error}</p>
					</div>
				</div>
			)}

			{/* Isola o stacking context da cena WebGL em z-0 para nenhum <Html> invadir o HUD */}
			<div className="relative z-0 h-full w-full">
				<SceneErrorBoundary>
					<AstrolabeScene />
				</SceneErrorBoundary>
			</div>

			<ActionRail />
			<SelectionCard />
			<GuidedTourOverlay />
			<MarkdownDrawer />
			<ProfileBadge />
			<ProfileDrawer />
			<SecurityDrawer />
			<CommandPalette />

			<div className="pointer-events-none fixed bottom-4 left-1/2 z-20 hidden -translate-x-1/2 rounded-lg border border-cyan-400/25 bg-[#050914]/80 px-3 py-1.5 text-[10px] tracking-wider whitespace-nowrap text-cyan-300/75 xl:block">
				ARRASTE: ORBITAR · SCROLL: ZOOM · CTRL+K: BUSCAR · CLIQUE: DOCS &amp;
				BLAST RADIUS
			</div>
		</main>
	);
}
