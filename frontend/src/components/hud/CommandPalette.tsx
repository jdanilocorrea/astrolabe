import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import {
	computeBlastRadius,
	getEffectiveStatus,
} from "../../utils/blastRadius";
import { STATUS_THEME } from "../canvas/statusTheme";

export function CommandPalette() {
	const topology = useAstrolabeStore((s) => s.topology);
	const searchOpen = useAstrolabeStore((s) => s.searchOpen);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const setSearchOpen = useAstrolabeStore((s) => s.setSearchOpen);
	const focusNode = useAstrolabeStore((s) => s.focusNode);

	const [query, setQuery] = useState("");
	const inputRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setSearchOpen(!searchOpen);
			} else if (event.key === "Escape" && searchOpen) {
				setSearchOpen(false);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [searchOpen, setSearchOpen]);

	useEffect(() => {
		if (searchOpen) {
			setQuery("");
			window.setTimeout(() => inputRef.current?.focus(), 20);
		}
	}, [searchOpen]);

	const { results, blastImpacts } = useMemo(() => {
		if (!topology) return { results: [], blastImpacts: new Map() };
		const impacts = computeBlastRadius(
			topology.nodes,
			topology.edges,
			simulatedFailureNodeId,
		);
		const term = query.trim().toLowerCase();

		const matched = topology.nodes.filter((node) => {
			if (!term) return true;
			const effStatus = getEffectiveStatus(node, impacts);
			return [
				node.name,
				node.host,
				node.cloud,
				node.namespace,
				effStatus,
				...node.tags,
			]
				.join(" ")
				.toLowerCase()
				.includes(term);
		});

		return { results: matched, blastImpacts: impacts };
	}, [topology, query, simulatedFailureNodeId]);

	if (!searchOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-24">
			<button
				type="button"
				aria-label="Fechar busca rápida"
				onClick={() => setSearchOpen(false)}
				className="fixed inset-0 bg-[#02050d]/75 backdrop-blur-xs"
			/>

			<div className="cyber-panel relative z-10 w-full max-w-xl overflow-hidden rounded-xl text-cyan-50">
				<div className="flex items-center gap-2.5 border-b border-cyan-400/30 px-4 py-3">
					<Search className="h-4 w-4 text-cyan-300" />
					<input
						ref={inputRef}
						type="text"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="Buscar serviço, namespace, cloud, host ou tag..."
						className="w-full bg-transparent text-xs text-cyan-50 placeholder-slate-400 outline-none"
					/>
					<button
						type="button"
						onClick={() => setSearchOpen(false)}
						className="cyber-magenta-btn rounded p-1"
						aria-label="Fechar"
					>
						<X className="h-3.5 w-3.5" />
					</button>
				</div>

				<ul className="max-h-80 divide-y divide-cyan-400/15 overflow-y-auto">
					{results.length === 0 ? (
						<li className="px-4 py-6 text-center text-xs text-slate-400">
							Nenhum serviço encontrado para &ldquo;{query}&rdquo;.
						</li>
					) : (
						results.map((node) => {
							const effStatus = getEffectiveStatus(node, blastImpacts);
							const theme = STATUS_THEME[effStatus];
							return (
								<li key={node.id}>
									<button
										type="button"
										onClick={() => focusNode(node.id, false)}
										className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-cyan-500/10"
									>
										<div>
											<div className="text-xs font-semibold text-cyan-200">
												{node.name}
											</div>
											<div className="mt-0.5 text-[10px] text-slate-400">
												{node.host} · {node.cloud} ·{" "}
												<span className="text-fuchsia-300">
													{node.namespace}
												</span>
											</div>
										</div>
										<span
											className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${theme.badgeClass}`}
										>
											{theme.label}
										</span>
									</button>
								</li>
							);
						})
					)}
				</ul>
			</div>
		</div>
	);
}
