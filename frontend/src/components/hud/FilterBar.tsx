import { Filter, Flame, RotateCcw, Search, X } from "lucide-react";
import { useMemo } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import type { ServiceStatus } from "../../types/topology";
import { computeBlastRadius } from "../../utils/blastRadius";

const STATUS_OPTIONS: {
	value: ServiceStatus;
	label: string;
	activeClass: string;
}[] = [
	{
		value: "healthy",
		label: "HEALTHY",
		activeClass: "border-emerald-400 bg-emerald-500/25 text-emerald-200",
	},
	{
		value: "building",
		label: "BUILDING",
		activeClass: "border-yellow-300 bg-yellow-400/20 text-yellow-100",
	},
	{
		value: "error",
		label: "ERROR",
		activeClass: "border-rose-400 bg-rose-500/25 text-rose-100",
	},
];

export function FilterBar() {
	const topology = useAstrolabeStore((s) => s.topology);
	const statusFilters = useAstrolabeStore((s) => s.statusFilters);
	const namespaceFilter = useAstrolabeStore((s) => s.namespaceFilter);
	const cloudFilter = useAstrolabeStore((s) => s.cloudFilter);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const toggleStatusFilter = useAstrolabeStore((s) => s.toggleStatusFilter);
	const setNamespaceFilter = useAstrolabeStore((s) => s.setNamespaceFilter);
	const setCloudFilter = useAstrolabeStore((s) => s.setCloudFilter);
	const clearFilters = useAstrolabeStore((s) => s.clearFilters);
	const setSearchOpen = useAstrolabeStore((s) => s.setSearchOpen);
	const setSimulatedFailureNodeId = useAstrolabeStore(
		(s) => s.setSimulatedFailureNodeId,
	);

	const { namespaces, clouds, affectedCount } = useMemo(() => {
		const ns = new Set<string>();
		const cl = new Set<string>();
		for (const node of topology?.nodes ?? []) {
			ns.add(node.namespace);
			cl.add(node.cloud);
		}
		const impacts = topology
			? computeBlastRadius(
					topology.nodes,
					topology.edges,
					simulatedFailureNodeId,
				)
			: new Map();

		return {
			namespaces: Array.from(ns).sort(),
			clouds: Array.from(cl).sort(),
			affectedCount: Math.max(0, impacts.size - 1),
		};
	}, [topology, simulatedFailureNodeId]);

	const hasFilters =
		statusFilters.length > 0 ||
		namespaceFilter !== null ||
		cloudFilter !== null;

	return (
		<>
			<div className="pointer-events-none fixed inset-x-0 top-[4.65rem] z-20 flex justify-center px-4">
				<div className="cyber-panel pointer-events-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px]">
					<div className="flex flex-wrap items-center gap-2">
						<span className="flex items-center gap-1 text-[10px] tracking-widest text-cyan-300/75 uppercase">
							<Filter className="h-3 w-3" />
							Filtros
						</span>

						<div className="flex items-center gap-1">
							{STATUS_OPTIONS.map((opt) => {
								const active = statusFilters.includes(opt.value);
								return (
									<button
										key={opt.value}
										type="button"
										onClick={() => toggleStatusFilter(opt.value)}
										className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition ${
											active
												? opt.activeClass
												: "border-cyan-400/25 bg-slate-950/60 text-slate-400 hover:text-cyan-200"
										}`}
									>
										{opt.label}
									</button>
								);
							})}
						</div>

						<select
							aria-label="Filtrar por namespace"
							value={namespaceFilter ?? ""}
							onChange={(e) => setNamespaceFilter(e.target.value || null)}
							className="rounded border border-cyan-400/35 bg-[#061124] px-2 py-1 text-[11px] text-cyan-100 outline-none focus:border-cyan-300"
						>
							<option value="">Todos os namespaces</option>
							{namespaces.map((ns) => (
								<option key={ns} value={ns}>
									{ns}
								</option>
							))}
						</select>

						<select
							aria-label="Filtrar por cloud ou máquina"
							value={cloudFilter ?? ""}
							onChange={(e) => setCloudFilter(e.target.value || null)}
							className="max-w-52 rounded border border-cyan-400/35 bg-[#061124] px-2 py-1 text-[11px] text-cyan-100 outline-none focus:border-cyan-300"
						>
							<option value="">Todas as clouds / máquinas</option>
							{clouds.map((cloud) => (
								<option key={cloud} value={cloud}>
									{cloud}
								</option>
							))}
						</select>

						{hasFilters && (
							<button
								type="button"
								onClick={clearFilters}
								className="flex items-center gap-1 rounded border border-fuchsia-400/50 bg-fuchsia-950/40 px-2 py-0.5 text-[10px] text-fuchsia-200 hover:bg-fuchsia-900/50"
							>
								<X className="h-3 w-3" />
								<span>Limpar</span>
							</button>
						)}
					</div>

					<button
						type="button"
						onClick={() => setSearchOpen(true)}
						className="flex items-center gap-2 rounded-lg border border-cyan-400/45 bg-[#061326] px-2.5 py-1 text-[11px] text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-950/60"
					>
						<Search className="h-3.5 w-3.5 text-cyan-300" />
						<span>Buscar serviço</span>
						<kbd className="rounded border border-cyan-400/35 bg-slate-950 px-1.5 py-0.5 text-[9px] text-cyan-300">
							Ctrl+K
						</kbd>
					</button>
				</div>
			</div>

			{/* Banner de simulacao no rodape central (nunca empurra o topo nem colide com o Drawer) */}
			{simulatedFailureNodeId && (
				<div className="pointer-events-none fixed inset-x-0 bottom-12 z-30 flex justify-center px-4">
					<div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between gap-3 rounded-lg border border-rose-400/80 bg-rose-950/90 px-3.5 py-2 text-[11px] text-rose-100 shadow-[0_0_24px_rgba(255,31,82,0.4)] backdrop-blur-md">
						<div className="flex items-center gap-2">
							<Flame className="h-4 w-4 shrink-0 animate-pulse text-rose-300" />
							<span>
								<strong>BLAST RADIUS ATIVO:</strong>{" "}
								<span className="underline">{simulatedFailureNodeId}</span>{" "}
								offline ({affectedCount}{" "}
								{affectedCount === 1
									? "serviço dependente afetado"
									: "serviços dependentes afetados"}
								)
							</span>
						</div>
						<button
							type="button"
							onClick={() => setSimulatedFailureNodeId(null)}
							className="flex shrink-0 items-center gap-1 rounded border border-emerald-400/70 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
						>
							<RotateCcw className="h-3 w-3" />
							<span>Restaurar</span>
						</button>
					</div>
				</div>
			)}
		</>
	);
}
