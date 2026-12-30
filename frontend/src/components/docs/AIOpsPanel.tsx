import {
	Activity,
	AlertTriangle,
	ArrowDownLeft,
	ArrowUpRight,
	BookOpenCheck,
	CheckSquare,
	Coins,
	Flame,
	Gauge,
	RotateCcw,
	Square,
} from "lucide-react";
import { useEffect, useState } from "react";
import type {
	IncidentSeverity,
	ServiceEdge,
	ServiceNode,
} from "../../types/topology";
import type { BlastImpact } from "../../utils/blastRadius";
import { formatMemoryMb, formatUsd } from "../../utils/finops";

interface AIOpsPanelProps {
	node: ServiceNode;
	outboundEdges: ServiceEdge[];
	inboundEdges: ServiceEdge[];
	simulatedFailureNodeId: string | null;
	isSimulatedOrigin: boolean;
	cascadeList: BlastImpact[];
	onFocusNode: (nodeId: string, openDrawer?: boolean) => void;
	onToggleSimulation: () => void;
	onOpenFinOps: () => void;
}

const SEVERITY_STYLE: Record<IncidentSeverity, string> = {
	sev1: "border-rose-400/75 bg-rose-500/20 text-rose-200",
	sev2: "border-yellow-300/70 bg-yellow-400/15 text-yellow-200",
	sev3: "border-cyan-400/60 bg-cyan-500/15 text-cyan-200",
};

export function AIOpsPanel({
	node,
	outboundEdges,
	inboundEdges,
	simulatedFailureNodeId,
	isSimulatedOrigin,
	cascadeList,
	onFocusNode,
	onToggleSimulation,
	onOpenFinOps,
}: AIOpsPanelProps) {
	const [checkedSteps, setCheckedSteps] = useState<number[]>([]);

	// Limpa o checklist local ao trocar o servico inspecionado
	useEffect(() => {
		void node.id;
		setCheckedSteps([]);
	}, [node.id]);

	const toggleStep = (stepIdx: number) => {
		setCheckedSteps((prev) =>
			prev.includes(stepIdx)
				? prev.filter((item) => item !== stepIdx)
				: [...prev, stepIdx],
		);
	};

	const slo = node.slo ?? null;
	const resources = node.resources ?? null;
	const runbook = node.runbook ?? null;
	const budgetPct = slo?.error_budget_remaining_pct ?? 0;
	const budgetColorClass =
		budgetPct >= 50
			? "bg-emerald-400"
			: budgetPct >= 20
				? "bg-yellow-300"
				: "bg-rose-400";
	const latencyWithinSlo =
		slo !== null &&
		node.metrics.p95_ms !== null &&
		node.metrics.p95_ms <= slo.latency_p95_target_ms;

	return (
		<div className="space-y-4 text-xs">
			{/* Telemetria SRE — Golden Signals */}
			<section className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5">
				<div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
					<Activity className="h-3.5 w-3.5 text-emerald-300" />
					<span>SRE Golden Signals</span>
				</div>
				<div className="grid grid-cols-3 gap-2 text-center">
					<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
						<div className="text-[10px] text-slate-400">TRÁFEGO (RPS)</div>
						<div className="mt-1 text-sm font-bold text-cyan-200">
							{node.metrics.rps ?? "-"}
						</div>
					</div>
					<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
						<div className="text-[10px] text-slate-400">LATÊNCIA p95</div>
						<div className="mt-1 text-sm font-bold text-cyan-200">
							{node.metrics.p95_ms !== null ? `${node.metrics.p95_ms} ms` : "-"}
						</div>
					</div>
					<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
						<div className="text-[10px] text-slate-400">TAXA DE ERRO</div>
						<div
							className={`mt-1 text-sm font-bold ${
								(node.metrics.error_rate ?? 0) > 0
									? "text-rose-300"
									: "text-emerald-300"
							}`}
						>
							{node.metrics.error_rate !== null
								? `${node.metrics.error_rate}%`
								: "-"}
						</div>
					</div>
				</div>
			</section>

			{/* SLI / SLO & Error Budget */}
			{slo && (
				<section className="rounded-lg border border-cyan-400/35 bg-slate-950/65 p-3.5">
					<div className="mb-2.5 flex items-center justify-between gap-2">
						<div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
							<Gauge className="h-3.5 w-3.5 text-cyan-300" />
							<span>SLI / SLO &amp; Error Budget</span>
						</div>
						<span className="rounded border border-cyan-400/30 bg-cyan-950/60 px-1.5 py-0.5 text-[10px] text-cyan-200">
							Janela {slo.window}
						</span>
					</div>

					<div className="grid grid-cols-2 gap-2 text-[11px]">
						<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
							<div className="text-[10px] text-slate-400">
								META DISPONIBILIDADE
							</div>
							<div className="mt-0.5 text-sm font-bold text-cyan-100">
								{slo.availability_target}%
							</div>
						</div>
						<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
							<div className="text-[10px] text-slate-400">
								META LATÊNCIA p95
							</div>
							<div className="mt-0.5 flex items-baseline gap-1.5">
								<span className="text-sm font-bold text-cyan-100">
									≤ {slo.latency_p95_target_ms} ms
								</span>
								{node.metrics.p95_ms !== null && (
									<span
										className={`text-[10px] font-semibold ${
											latencyWithinSlo ? "text-emerald-300" : "text-rose-300"
										}`}
									>
										{latencyWithinSlo ? "OK" : "ACIMA"}
									</span>
								)}
							</div>
						</div>
					</div>

					<div className="mt-2.5">
						<div className="mb-1 flex items-center justify-between text-[10px]">
							<span className="tracking-wider text-slate-400 uppercase">
								Error Budget Restante
							</span>
							<span
								className={`font-bold ${
									budgetPct >= 50
										? "text-emerald-300"
										: budgetPct >= 20
											? "text-yellow-200"
											: "text-rose-300"
								}`}
							>
								{budgetPct}%
							</span>
						</div>
						<div className="h-2 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-cyan-400/20">
							<div
								className={`h-full rounded-full transition-all ${budgetColorClass}`}
								style={{ width: `${Math.max(0, Math.min(100, budgetPct))}%` }}
							/>
						</div>
					</div>
				</section>
			)}

			{/* FinOps & Resource Footprint */}
			{resources && (
				<section className="rounded-lg border border-yellow-300/30 bg-slate-950/65 p-3.5">
					<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
						<div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-yellow-200 uppercase">
							<Coins className="h-3.5 w-3.5" />
							<span>FinOps &amp; Footprint</span>
						</div>
						<button
							type="button"
							onClick={onOpenFinOps}
							className="text-[10px] font-semibold text-cyan-300 underline decoration-cyan-400/50 hover:text-cyan-100"
						>
							Ver consolidado FinOps
						</button>
					</div>

					<div className="grid grid-cols-3 gap-2 text-center text-[11px]">
						<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
							<div className="text-[9px] text-slate-400">MEMORY MAX</div>
							<div className="mt-0.5 font-bold text-cyan-100">
								{formatMemoryMb(resources.memory_max_mb)}
							</div>
						</div>
						<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
							<div className="text-[9px] text-slate-400">EDGE / MÊS</div>
							<div className="mt-0.5 font-bold text-emerald-300">
								{formatUsd(resources.monthly_edge_usd)}
							</div>
						</div>
						<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
							<div className="text-[9px] text-slate-400">CLOUD EQUIV.</div>
							<div className="mt-0.5 font-bold text-yellow-200">
								{formatUsd(resources.monthly_cloud_equiv_usd)}
							</div>
						</div>
					</div>

					<div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400">
						<span className="truncate">
							Ref.: {resources.cloud_equiv_label}
						</span>
						<span className="shrink-0 font-semibold text-cyan-200">
							CPUQuota {resources.cpu_quota_pct}%
						</span>
					</div>
				</section>
			)}

			{/* Runbook Interativo de Incidente (Read-Only) */}
			{runbook && (
				<section className="rounded-lg border border-yellow-300/35 bg-slate-950/65 p-3.5">
					<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
						<div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-yellow-200 uppercase">
							<BookOpenCheck className="h-3.5 w-3.5" />
							<span>Incident Runbook</span>
						</div>
						<div className="flex items-center gap-1.5">
							<span
								className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${SEVERITY_STYLE[runbook.severity]}`}
							>
								{runbook.severity}
							</span>
							<span className="text-[10px] text-slate-400">
								{checkedSteps.length}/{runbook.steps.length}
							</span>
						</div>
					</div>

					<p className="mb-2.5 text-[11px] font-semibold text-cyan-100">
						{runbook.title}
					</p>

					<ol className="space-y-1.5">
						{runbook.steps.map((stepText, idx) => {
							const done = checkedSteps.includes(idx);
							return (
								<li key={stepText}>
									<button
										type="button"
										onClick={() => toggleStep(idx)}
										aria-pressed={done}
										className={`flex w-full items-start gap-2 rounded border px-2.5 py-1.5 text-left text-[11px] leading-snug transition ${
											done
												? "border-emerald-400/45 bg-emerald-950/30 text-emerald-200 line-through opacity-85"
												: "border-cyan-400/20 bg-[#061124] text-slate-200 hover:border-cyan-400/45"
										}`}
									>
										{done ? (
											<CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
										) : (
											<Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300/70" />
										)}
										<span>{stepText}</span>
									</button>
								</li>
							);
						})}
					</ol>

					<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/15 pt-2.5">
						<button
							type="button"
							onClick={onToggleSimulation}
							className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
								isSimulatedOrigin
									? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
									: "border-rose-400/70 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
							}`}
						>
							{isSimulatedOrigin ? (
								<>
									<RotateCcw className="h-3.5 w-3.5" />
									<span>Encerrar Simulação</span>
								</>
							) : (
								<>
									<Flame className="h-3.5 w-3.5" />
									<span>Simular Incidente</span>
								</>
							)}
						</button>

						{checkedSteps.length > 0 && (
							<button
								type="button"
								onClick={() => setCheckedSteps([])}
								className="text-[10px] font-semibold text-slate-400 underline hover:text-cyan-200"
							>
								Limpar checklist
							</button>
						)}
					</div>
				</section>
			)}

			{/* Cartao de RCA real do HolmesGPT / Gemini */}
			<section className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-950/20 p-3.5">
				<div className="mb-2 flex items-center justify-between">
					<span className="text-[11px] font-bold tracking-wider text-fuchsia-300 uppercase">
						Diagnóstico AIOps (Read-Only)
					</span>
					<span className="rounded border border-fuchsia-400/35 px-1.5 py-0.5 text-[10px] text-fuchsia-200">
						{node.aiops_rca?.model ?? "gemini-3.8-flash"}
					</span>
				</div>

				{node.aiops_rca ? (
					<dl className="space-y-2 text-[11px]">
						<div>
							<dt className="text-slate-400">Resumo</dt>
							<dd className="mt-0.5 text-slate-100">
								{node.aiops_rca.summary}
							</dd>
						</div>
						<div>
							<dt className="text-slate-400">Causa Raiz</dt>
							<dd className="mt-0.5 text-slate-200">
								{node.aiops_rca.root_cause}
							</dd>
						</div>
						<div>
							<dt className="text-slate-400">Recomendação SRE</dt>
							<dd className="mt-0.5 text-cyan-200">
								{node.aiops_rca.recommendation}
							</dd>
						</div>
					</dl>
				) : (
					<p className="text-[11px] leading-relaxed text-emerald-200/90">
						Serviço operando dentro dos SLOs esperados. Use{" "}
						<strong>Simular Incidente</strong> para auditar a propagação de
						falhas (<em>Blast Radius</em>) pelas dependências críticas.
					</p>
				)}
			</section>

			{/* Mapa de Dependencias Upstream / Downstream */}
			<section className="rounded-lg border border-cyan-400/30 bg-slate-950/60 p-3.5">
				<div className="mb-2.5 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
					Topologia de Dependências
				</div>

				<div className="space-y-2.5 text-[11px]">
					<div>
						<div className="mb-1 flex items-center gap-1.5 text-[10px] tracking-wider text-slate-400 uppercase">
							<ArrowUpRight className="h-3.5 w-3.5 text-cyan-300" />
							<span>Depende de ({outboundEdges.length})</span>
						</div>
						{outboundEdges.length === 0 ? (
							<p className="text-slate-500">
								Nenhuma dependência de saída mapeada.
							</p>
						) : (
							<ul className="space-y-1">
								{outboundEdges.map((edge) => (
									<li
										key={edge.id}
										className="flex items-center justify-between gap-2 rounded border border-cyan-400/20 bg-[#061124] px-2.5 py-1.5"
									>
										<button
											type="button"
											onClick={() => onFocusNode(edge.target, true)}
											className="font-semibold text-cyan-200 underline decoration-cyan-400/40 hover:text-cyan-100"
										>
											{edge.target}
										</button>
										<div className="flex items-center gap-1.5">
											<span className="text-[10px] text-slate-400">
												{edge.protocol}
											</span>
											{edge.critical && (
												<span className="rounded border border-rose-400/60 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-200">
													CRÍTICA
												</span>
											)}
										</div>
									</li>
								))}
							</ul>
						)}
					</div>

					<div>
						<div className="mb-1 flex items-center gap-1.5 text-[10px] tracking-wider text-slate-400 uppercase">
							<ArrowDownLeft className="h-3.5 w-3.5 text-fuchsia-300" />
							<span>Consumido por ({inboundEdges.length})</span>
						</div>
						{inboundEdges.length === 0 ? (
							<p className="text-slate-500">
								Nenhum consumidor direto mapeado.
							</p>
						) : (
							<ul className="space-y-1">
								{inboundEdges.map((edge) => (
									<li
										key={edge.id}
										className="flex items-center justify-between gap-2 rounded border border-cyan-400/20 bg-[#061124] px-2.5 py-1.5"
									>
										<button
											type="button"
											onClick={() => onFocusNode(edge.source, true)}
											className="font-semibold text-cyan-200 underline decoration-cyan-400/40 hover:text-cyan-100"
										>
											{edge.source}
										</button>
										<div className="flex items-center gap-1.5">
											<span className="text-[10px] text-slate-400">
												{edge.protocol}
											</span>
											{edge.critical && (
												<span className="rounded border border-rose-400/60 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-200">
													CRÍTICA
												</span>
											)}
										</div>
									</li>
								))}
							</ul>
						)}
					</div>
				</div>
			</section>

			{/* Relatorio do Simulador de Blast Radius */}
			<section className="rounded-lg border border-cyan-400/30 bg-slate-950/60 p-3.5">
				<div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
					<AlertTriangle className="h-3.5 w-3.5 text-yellow-300" />
					<span>Simulação de Blast Radius</span>
				</div>

				{simulatedFailureNodeId ? (
					<div className="space-y-2.5 text-[11px]">
						<p className="text-rose-200">
							Origem da falha simulada:{" "}
							<strong>{simulatedFailureNodeId}</strong>
						</p>

						{cascadeList.length === 0 ? (
							<p className="text-slate-300">
								Nenhum outro serviço depende diretamente de{" "}
								<strong>{simulatedFailureNodeId}</strong> (impacto contido).
							</p>
						) : (
							<ul className="space-y-1.5">
								{cascadeList.map((impact) => (
									<li
										key={impact.nodeId}
										className="flex items-center justify-between gap-2 rounded border border-cyan-400/20 bg-[#061124] px-2.5 py-1.5"
									>
										<div>
											<button
												type="button"
												onClick={() => onFocusNode(impact.nodeId, true)}
												className="font-semibold text-cyan-200 underline decoration-cyan-400/40 hover:text-cyan-100"
											>
												{impact.nodeId}
											</button>
											<div className="text-[10px] text-slate-400">
												via {impact.causedBy} ({impact.protocol})
											</div>
										</div>
										<span
											className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
												impact.severity === "critical"
													? "border-rose-400/80 bg-rose-500/20 text-rose-200"
													: "border-yellow-300/80 bg-yellow-400/15 text-yellow-200"
											}`}
										>
											{impact.severity === "critical" ? "CRÍTICO" : "DEGRADADO"}
										</span>
									</li>
								))}
							</ul>
						)}
					</div>
				) : (
					<p className="text-[11px] text-slate-300">
						Nenhuma falha simulada no momento. Clique em{" "}
						<strong>Simular Queda</strong> para propagar o impacto pelas
						dependências críticas do grafo.
					</p>
				)}
			</section>

			{/* Tags do servico */}
			{node.tags.length > 0 && (
				<div className="flex flex-wrap gap-1.5">
					{node.tags.map((tag) => (
						<span
							key={tag}
							className="rounded border border-cyan-400/30 bg-cyan-950/50 px-2 py-0.5 text-[10px] text-cyan-200"
						>
							#{tag}
						</span>
					))}
				</div>
			)}
		</div>
	);
}
