import { useEffect } from "react";
import { AstrolabeScene } from "./components/canvas/AstrolabeScene";
import { SelectionCard } from "./components/hud/SelectionCard";
import { TopBar } from "./components/hud/TopBar";
import { useAstrolabeStore } from "./store/useAstrolabeStore";

export function App() {
	const loadTopology = useAstrolabeStore((s) => s.loadTopology);
	const loading = useAstrolabeStore((s) => s.loading);
	const error = useAstrolabeStore((s) => s.error);

	useEffect(() => {
		void loadTopology();
	}, [loadTopology]);

	return (
		<main className="relative h-screen w-screen overflow-hidden bg-[#050914]">
			<TopBar />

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

			<AstrolabeScene />
			<SelectionCard />

			<div className="pointer-events-none fixed bottom-4 left-4 z-20 hidden rounded-lg border border-cyan-400/25 bg-[#050914]/80 px-3 py-1.5 text-[10px] tracking-wider text-cyan-300/75 sm:block">
				ARRASTE: ORBITAR · SCROLL: ZOOM · HOVER: INSPECIONAR · CLIQUE: FIXAR
				SERVIÇO
			</div>
		</main>
	);
}
