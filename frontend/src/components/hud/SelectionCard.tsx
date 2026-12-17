import { ExternalLink, FileText, X } from "lucide-react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import { STATUS_THEME } from "../canvas/statusTheme";

export function SelectionCard() {
	const topology = useAstrolabeStore((s) => s.topology);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const setSelectedNodeId = useAstrolabeStore((s) => s.setSelectedNodeId);

	const node = topology?.nodes.find((n) => n.id === selectedNodeId);
	if (!node) return null;

	const theme = STATUS_THEME[node.status];
	const docHref = `/${node.doc_path}`;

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

			{node.aiops_rca && (
				<div className="mt-3 rounded-lg border border-fuchsia-400/35 bg-fuchsia-950/25 p-2.5 text-[11px]">
					<div className="mb-1 text-[10px] font-bold tracking-wider text-fuchsia-300 uppercase">
						AIOps RCA ({node.aiops_rca.model})
					</div>
					<p className="text-slate-200">{node.aiops_rca.summary}</p>
				</div>
			)}

			<a
				href={docHref}
				target="_blank"
				rel="noreferrer"
				className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
			>
				<FileText className="h-3.5 w-3.5" />
				<span>Abrir {node.doc_path}</span>
				<ExternalLink className="h-3 w-3 opacity-75" />
			</a>
		</aside>
	);
}
