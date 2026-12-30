import { ArrowLeft, ArrowRight, Compass, ExternalLink, X } from "lucide-react";
import { useEffect } from "react";
import { GUIDED_TOUR_STEPS } from "../../data/guidedTour";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

export function GuidedTourOverlay() {
	const tourStepIndex = useAstrolabeStore((s) => s.tourStepIndex);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const goToTourStep = useAstrolabeStore((s) => s.goToTourStep);
	const nextTourStep = useAstrolabeStore((s) => s.nextTourStep);
	const prevTourStep = useAstrolabeStore((s) => s.prevTourStep);
	const stopTour = useAstrolabeStore((s) => s.stopTour);
	const openDocDrawer = useAstrolabeStore((s) => s.openDocDrawer);
	const openSecurityDrawer = useAstrolabeStore((s) => s.openSecurityDrawer);

	useEffect(() => {
		if (tourStepIndex === null) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				stopTour();
			} else if (event.key === "ArrowRight") {
				nextTourStep();
			} else if (event.key === "ArrowLeft") {
				prevTourStep();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [tourStepIndex, stopTour, nextTourStep, prevTourStep]);

	if (tourStepIndex === null) return null;

	const step = GUIDED_TOUR_STEPS[tourStepIndex];
	if (!step) return null;

	const totalSteps = GUIDED_TOUR_STEPS.length;
	const isFirst = tourStepIndex === 0;
	const isLast = tourStepIndex === totalSteps - 1;

	const handleStepAction = () => {
		if (step.actionKind === "secops") {
			openSecurityDrawer();
			return;
		}
		openDocDrawer(step.nodeId, step.actionKind);
	};

	return (
		<section
			aria-label="Tour Guiado da Arquitetura Astrolabe"
			className={`cyber-panel fixed left-1/2 z-30 w-[34rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl p-4 text-xs text-cyan-50 shadow-[0_0_30px_rgba(0,240,255,0.22)] ${
				simulatedFailureNodeId
					? "bottom-32 sm:bottom-28"
					: "bottom-20 sm:bottom-16"
			}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-fuchsia-300 uppercase">
						<Compass className="h-3.5 w-3.5 text-cyan-300" />
						<span>{step.pillar}</span>
						<span className="text-slate-400">
							({tourStepIndex + 1}/{totalSteps})
						</span>
					</div>
					<h2 className="mt-1 text-sm font-bold tracking-wide text-cyan-200">
						{step.title}
					</h2>
				</div>

				<button
					type="button"
					onClick={stopTour}
					className="cyber-magenta-btn shrink-0 rounded-lg p-1"
					aria-label="Encerrar tour guiado"
					title="Encerrar tour (Esc)"
				>
					<X className="h-3.5 w-3.5" />
				</button>
			</div>

			<p className="mt-2 text-[11px] leading-relaxed text-slate-200">
				{step.description}
			</p>

			<div className="mt-2.5 flex flex-wrap gap-1.5">
				{step.highlights.map((item) => (
					<span
						key={item}
						className="rounded border border-cyan-400/35 bg-cyan-950/55 px-2 py-0.5 text-[10px] font-medium text-cyan-200"
					>
						{item}
					</span>
				))}
			</div>

			{/* Barra de progresso clicavel + navegacao */}
			<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/20 pt-2.5">
				<div className="flex items-center gap-2">
					<button
						type="button"
						onClick={handleStepAction}
						className="flex items-center gap-1.5 rounded-lg border border-fuchsia-400/60 bg-fuchsia-500/15 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/25"
					>
						<ExternalLink className="h-3 w-3" />
						<span>{step.actionLabel}</span>
					</button>

					<nav
						className="hidden items-center gap-1 sm:flex"
						aria-label="Passos do tour"
					>
						{GUIDED_TOUR_STEPS.map((entry, idx) => (
							<button
								key={entry.id}
								type="button"
								onClick={() => goToTourStep(idx)}
								aria-label={`Ir para cena ${idx + 1}: ${entry.title}`}
								className={`h-1.5 rounded-full transition-all ${
									idx === tourStepIndex
										? "w-6 bg-cyan-300 shadow-[0_0_8px_rgba(0,240,255,0.8)]"
										: "w-2 bg-cyan-400/30 hover:bg-cyan-300/60"
								}`}
							/>
						))}
					</nav>
				</div>

				<div className="flex items-center gap-1.5">
					<button
						type="button"
						onClick={prevTourStep}
						disabled={isFirst}
						className="flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-950/60 disabled:cursor-not-allowed disabled:opacity-40"
					>
						<ArrowLeft className="h-3 w-3" />
						<span>Anterior</span>
					</button>

					<button
						type="button"
						onClick={isLast ? stopTour : nextTourStep}
						className="flex items-center gap-1 rounded-lg border border-cyan-400/70 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/30"
					>
						<span>{isLast ? "Concluir" : "Próximo"}</span>
						{!isLast && <ArrowRight className="h-3 w-3" />}
					</button>
				</div>
			</div>
		</section>
	);
}
