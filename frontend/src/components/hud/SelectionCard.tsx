import { Bot, FileText, Flame, RotateCcw, X } from "lucide-react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import { getEffectiveStatus } from "../../utils/blastRadius";
import { formatMemoryMb } from "../../utils/finops";
import { STATUS_THEME } from "../../utils/statusTheme";

export function SelectionCard() {
	const topology = useAstrolabeStore((s) => s.topology);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const tourStepIndex = useAstrolabeStore((s) => s.tourStepIndex);
	const tagFilter = useAstrolabeStore((s) => s.tagFilter);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const blastImpacts = useAstrolabeStore((s) => s.blastImpacts);
	const setSelectedNodeId = useAstrolabeStore((s) => s.setSelectedNodeId);
	const openDocDrawer = useAstrolabeStore((s) => s.openDocDrawer);
	const setTagFilter = useAstrolabeStore((s) => s.setTagFilter);
	const setSimulatedFailureNodeId = useAstrolabeStore(
		(s) => s.setSimulatedFailureNodeId,
	);

	const node = topology?.nodes.find((n) => n.id === selectedNodeId);
	if (!node || docDrawerOpen || tourStepIndex !== null) return null;

	const effectiveStatus = getEffectiveStatus(node, blastImpacts);
	const theme = STATUS_THEME[effectiveStatus];
	const isSimulatedOrigin = simulatedFailureNodeId === node.id;

	return (
		<aside className="cyber-panel fixed right-4 bottom-4 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl p-4 text-xs text-cyan-50">
			<div className="mb-3 flex items-start justify-between gap-2 border-b border-cyan-400/25 pb-2">
				<div>
					<p className="text-[10px] tracking-[0.18em] text-cyan-300/75 uppercase">
						SERVIÇO SELECIONADO
					</p>
					<h2 className="mt-0.5 text-sm font-bold text-cyan-200">
						{node.name}
					</h2>
				</div>
				<div className="flex items-center gap-2">
					<span
						className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${theme.badgeClass}`}
					>
						{theme.label}
					</span>
					<button
						type="button"
						onClick={() => setSelectedNodeId(null)}
						className="cyber-magenta-btn rounded p-1"
						aria-label="Fechar painel do serviço"
					>
						<X className="h-3.5 w-3.5" />
					</button>
				</div>
			</div>

			<dl className="space-y-1.5 text-[11px]">
				<div className="flex justify-between gap-2">
					<dt className="text-slate-400">Host</dt>
					<dd className="font-medium text-cyan-100">{node.host}</dd>
				</div>
				<div className="flex justify-between gap-2">
					<dt className="text-slate-400">Cloud / Máquina</dt>
					<dd className="text-right font-medium text-cyan-100">{node.cloud}</dd>
				</div>
				<div className="flex justify-between gap-2">
					<dt className="text-slate-400">Namespace</dt>
					<dd className="font-medium text-fuchsia-300">{node.namespace}</dd>
				</div>
			</dl>

			<div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-cyan-400/20 bg-slate-950/60 p-2 text-center text-[10px]">
				<div>
					<div className="text-slate-400">RPS</div>
					<div className="font-semibold text-cyan-200">
						{node.metrics.rps ?? "-"}
					</div>
				</div>
				<div>
					<div className="text-slate-400">p95 (ms)</div>
					<div className="font-semibold text-cyan-200">
						{node.metrics.p95_ms ?? "-"}
					</div>
				</div>
				<div>
					<div className="text-slate-400">Erro %</div>
					<div className="font-semibold text-cyan-200">
						{node.metrics.error_rate ?? "-"}
					</div>
				</div>
			</div>

			{node.slo && (
				<div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-cyan-400/25 bg-[#061124]/85 px-2.5 py-1.5 text-[10px]">
					<div className="truncate text-slate-300">
						<span className="font-semibold text-cyan-200">
							SLO {node.slo.availability_target}%
						</span>
						<span className="text-slate-400">
							{" "}
							· p95 ≤ {node.slo.latency_p95_target_ms}ms
						</span>
						{node.resources && (
							<span className="text-cyan-300/80">
								{" "}
								· {formatMemoryMb(node.resources.memory_max_mb)}
							</span>
						)}
					</div>
					<span
						className={`shrink-0 rounded border px-1.5 py-0.5 font-semibold ${
							node.slo.error_budget_remaining_pct >= 50
								? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
								: node.slo.error_budget_remaining_pct >= 20
									? "border-yellow-300/60 bg-yellow-400/15 text-yellow-200"
									: "border-rose-400/65 bg-rose-500/20 text-rose-200"
						}`}
					>
						Budget {node.slo.error_budget_remaining_pct}%
					</span>
				</div>
			)}

			{node.tags.length > 0 && (
				<div className="mt-3 flex flex-wrap gap-1">
					{node.tags.map((tag) => {
						const active = tagFilter === tag;
						return (
							<button
								key={tag}
								type="button"
								onClick={() => setTagFilter(active ? null : tag)}
								title={
									active
										? `Remover filtro #${tag}`
										: `Destacar serviços com #${tag}`
								}
								className={`rounded border px-1.5 py-0.5 text-[10px] font-medium transition ${
									active
										? "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100"
										: "border-cyan-400/30 bg-cyan-950/50 text-cyan-200 hover:border-cyan-300/70 hover:bg-cyan-900/50"
								}`}
							>
								#{tag}
							</button>
						);
					})}
				</div>
			)}

			{node.aiops_rca && (
				<div className="mt-3 rounded-lg border border-fuchsia-400/35 bg-fuchsia-950/25 p-2.5 text-[11px]">
					<div className="mb-1 text-[10px] font-bold tracking-wider text-fuchsia-300 uppercase">
						AIOps RCA ({node.aiops_rca.model})
					</div>
					<p className="text-slate-200">{node.aiops_rca.summary}</p>
				</div>
			)}

			<div className="mt-3 flex flex-col gap-2">
				<button
					type="button"
					onClick={() => openDocDrawer(node.id, "docs")}
					className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/65 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
				>
					<FileText className="h-3.5 w-3.5" />
					<span>Ler {node.doc_path}</span>
				</button>

				<div className="grid grid-cols-2 gap-2">
					<button
						type="button"
						onClick={() => openDocDrawer(node.id, "aiops")}
						className="flex items-center justify-center gap-1.5 rounded-lg border border-fuchsia-400/55 bg-fuchsia-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/25"
					>
						<Bot className="h-3.5 w-3.5" />
						<span>AIOps RCA</span>
					</button>

					<button
						type="button"
						onClick={() =>
							setSimulatedFailureNodeId(isSimulatedOrigin ? null : node.id)
						}
						className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
							isSimulatedOrigin
								? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
								: "border-rose-400/65 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
						}`}
					>
						{isSimulatedOrigin ? (
							<>
								<RotateCcw className="h-3.5 w-3.5" />
								<span>Restaurar</span>
							</>
						) : (
							<>
								<Flame className="h-3.5 w-3.5" />
								<span>Simular Queda</span>
							</>
						)}
					</button>
				</div>
			</div>
		</aside>
	);
}
