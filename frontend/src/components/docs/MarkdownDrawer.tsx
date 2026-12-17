import {
	Activity,
	AlertTriangle,
	ArrowDownLeft,
	ArrowUpRight,
	Bot,
	Check,
	Copy,
	FileText,
	Flame,
	Link2,
	RotateCcw,
	X,
} from "lucide-react";
import {
	type ComponentPropsWithoutRef,
	isValidElement,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { fetchMarkdownDocument } from "../../services/docClient";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import {
	computeBlastRadius,
	getEffectiveStatus,
} from "../../utils/blastRadius";
import { STATUS_THEME } from "../canvas/statusTheme";

function CodePreBlock({ children, ...rest }: ComponentPropsWithoutRef<"pre">) {
	const preRef = useRef<HTMLPreElement | null>(null);
	const [copied, setCopied] = useState(false);

	let language = "code";
	if (isValidElement<{ className?: string }>(children)) {
		const match = children.props.className?.match(/language-([\w-]+)/);
		if (match?.[1]) language = match[1];
	}

	const handleCopy = async () => {
		const text = preRef.current?.textContent ?? "";
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1600);
		} catch {
			// Clipboard indisponivel
		}
	};

	return (
		<div className="my-3 overflow-hidden rounded-lg border border-cyan-400/35 bg-[#030712]">
			<div className="flex items-center justify-between border-b border-cyan-400/20 bg-[#061124] px-3 py-1.5">
				<span className="text-[10px] font-semibold tracking-widest text-cyan-300/80 uppercase">
					{language}
				</span>
				<button
					type="button"
					onClick={() => void handleCopy()}
					className="flex items-center gap-1 rounded border border-cyan-400/40 bg-[#071428] px-2 py-0.5 text-[10px] text-cyan-200 transition hover:bg-cyan-900/60"
					title="Copiar comando"
				>
					{copied ? (
						<Check className="h-3 w-3 text-emerald-300" />
					) : (
						<Copy className="h-3 w-3" />
					)}
					<span>{copied ? "COPIADO" : "COPIAR"}</span>
				</button>
			</div>
			<pre
				ref={preRef}
				{...rest}
				className="overflow-x-auto p-3.5 text-[11px] leading-relaxed text-cyan-100"
			>
				{children}
			</pre>
		</div>
	);
}

const MARKDOWN_COMPONENTS: Components = {
	h1: ({ children }) => (
		<h1 className="mb-3 border-b border-cyan-400/35 pb-2 text-lg font-bold tracking-wide text-cyan-300">
			{children}
		</h1>
	),
	h2: ({ children }) => (
		<h2 className="mt-5 mb-2 text-xs font-bold tracking-[0.16em] text-fuchsia-300 uppercase">
			{children}
		</h2>
	),
	h3: ({ children }) => (
		<h3 className="mt-4 mb-1.5 text-xs font-semibold text-cyan-200">
			{children}
		</h3>
	),
	p: ({ children }) => (
		<p className="my-2 text-xs leading-relaxed text-slate-200">{children}</p>
	),
	ul: ({ children }) => (
		<ul className="my-2 list-disc space-y-1.5 pl-5 text-xs text-slate-200">
			{children}
		</ul>
	),
	ol: ({ children }) => (
		<ol className="my-2 list-decimal space-y-1.5 pl-5 text-xs text-slate-200">
			{children}
		</ol>
	),
	li: ({ children }) => <li className="leading-relaxed">{children}</li>,
	strong: ({ children }) => (
		<strong className="font-semibold text-cyan-100">{children}</strong>
	),
	code: ({ children, className }) => {
		const isFenced = Boolean(className?.includes("language-"));
		if (isFenced) {
			return <code className="font-mono text-cyan-100">{children}</code>;
		}
		return (
			<code className="rounded border border-cyan-400/25 bg-cyan-950/60 px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
				{children}
			</code>
		);
	},
	pre: CodePreBlock,
	a: ({ href, children }) => (
		<a
			href={href}
			target="_blank"
			rel="noreferrer"
			className="text-cyan-300 underline decoration-cyan-400/60 hover:text-cyan-100"
		>
			{children}
		</a>
	),
	table: ({ children }) => (
		<div className="my-3 overflow-x-auto rounded border border-cyan-400/25">
			<table className="w-full border-collapse text-left text-[11px]">
				{children}
			</table>
		</div>
	),
	th: ({ children }) => (
		<th className="border-b border-cyan-400/30 bg-cyan-950/50 px-2.5 py-1.5 font-semibold text-cyan-200">
			{children}
		</th>
	),
	td: ({ children }) => (
		<td className="border-b border-cyan-400/15 px-2.5 py-1.5 text-slate-200">
			{children}
		</td>
	),
};

export function MarkdownDrawer() {
	const topology = useAstrolabeStore((s) => s.topology);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const drawerTab = useAstrolabeStore((s) => s.drawerTab);
	const simulatedFailureNodeId = useAstrolabeStore(
		(s) => s.simulatedFailureNodeId,
	);
	const closeDocDrawer = useAstrolabeStore((s) => s.closeDocDrawer);
	const setDrawerTab = useAstrolabeStore((s) => s.setDrawerTab);
	const setSimulatedFailureNodeId = useAstrolabeStore(
		(s) => s.setSimulatedFailureNodeId,
	);
	const focusNode = useAstrolabeStore((s) => s.focusNode);

	const [docContent, setDocContent] = useState<string>("");
	const [docSource, setDocSource] = useState<"live-api" | "static-docs" | null>(
		null,
	);
	const [docLoading, setDocLoading] = useState(false);
	const [docError, setDocError] = useState<string | null>(null);
	const [linkCopied, setLinkCopied] = useState(false);

	const node = topology?.nodes.find((n) => n.id === selectedNodeId) ?? null;

	const { blastImpacts, outboundEdges, inboundEdges } = useMemo(() => {
		if (!topology || !node) {
			return { blastImpacts: new Map(), outboundEdges: [], inboundEdges: [] };
		}
		return {
			blastImpacts: computeBlastRadius(
				topology.nodes,
				topology.edges,
				simulatedFailureNodeId,
			),
			outboundEdges: topology.edges.filter((e) => e.source === node.id),
			inboundEdges: topology.edges.filter((e) => e.target === node.id),
		};
	}, [topology, node, simulatedFailureNodeId]);

	useEffect(() => {
		if (!docDrawerOpen || !node) return;
		let cancelled = false;
		setDocLoading(true);
		setDocError(null);

		void fetchMarkdownDocument(node.doc_path)
			.then((res) => {
				if (cancelled) return;
				setDocContent(res.content);
				setDocSource(res.source);
				setDocLoading(false);
			})
			.catch((err: unknown) => {
				if (cancelled) return;
				setDocError(
					err instanceof Error ? err.message : "Erro ao carregar Markdown",
				);
				setDocLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [docDrawerOpen, node]);

	useEffect(() => {
		if (!docDrawerOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") closeDocDrawer();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [docDrawerOpen, closeDocDrawer]);

	const handleCopyDeepLink = async () => {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setLinkCopied(true);
			window.setTimeout(() => setLinkCopied(false), 1800);
		} catch {
			// Clipboard indisponivel
		}
	};

	if (!docDrawerOpen || !node) return null;

	const effectiveStatus = getEffectiveStatus(node, blastImpacts);
	const theme = STATUS_THEME[effectiveStatus];
	const isSimulatedOrigin = simulatedFailureNodeId === node.id;
	const nodeImpact = blastImpacts.get(node.id);
	const cascadeList = Array.from(blastImpacts.values()).filter(
		(i) => i.severity !== "origin",
	);

	return (
		<aside className="cyber-panel fixed top-[7.85rem] right-4 bottom-4 z-40 flex w-[34rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl text-cyan-50 select-text">
			{/* Cabecalho do Drawer */}
			<div className="border-b border-cyan-400/30 bg-[#061224]/95 p-4">
				<div className="flex items-start justify-between gap-3">
					<div>
						<div className="flex items-center gap-2">
							<h2 className="text-base font-bold tracking-wide text-cyan-300">
								{node.name}
							</h2>
							<span
								className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${theme.badgeClass}`}
							>
								{nodeImpact ? `${theme.label} · SIM` : theme.label}
							</span>
						</div>
						<p className="mt-1 text-[11px] text-slate-300">
							{node.host} · {node.cloud} ·{" "}
							<span className="text-fuchsia-300">{node.namespace}</span>
						</p>
					</div>

					<div className="flex items-center gap-1.5">
						<button
							type="button"
							onClick={() => void handleCopyDeepLink()}
							className="flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-950/60 px-2 py-1.5 text-[10px] font-semibold text-cyan-200 transition hover:bg-cyan-900/70"
							title="Copiar link direto (Deep-Link) deste serviço"
						>
							{linkCopied ? (
								<Check className="h-3.5 w-3.5 text-emerald-300" />
							) : (
								<Link2 className="h-3.5 w-3.5" />
							)}
							<span className="hidden sm:inline">
								{linkCopied ? "COPIADO" : "LINK"}
							</span>
						</button>
						<button
							type="button"
							onClick={closeDocDrawer}
							className="cyber-magenta-btn rounded-lg p-1.5"
							aria-label="Fechar documentação"
						>
							<X className="h-4 w-4" />
						</button>
					</div>
				</div>

				{/* Abas + Botao Blast Radius */}
				<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
					<div className="flex gap-1.5">
						<button
							type="button"
							onClick={() => setDrawerTab("docs")}
							className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
								drawerTab === "docs"
									? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
									: "border-cyan-400/25 bg-slate-950/50 text-slate-400 hover:text-cyan-200"
							}`}
						>
							<FileText className="h-3.5 w-3.5" />
							<span>Documentação (.md)</span>
						</button>
						<button
							type="button"
							onClick={() => setDrawerTab("aiops")}
							className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
								drawerTab === "aiops"
									? "border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200"
									: "border-cyan-400/25 bg-slate-950/50 text-slate-400 hover:text-fuchsia-200"
							}`}
						>
							<Bot className="h-3.5 w-3.5" />
							<span>AIOps &amp; SRE</span>
						</button>
					</div>

					<button
						type="button"
						onClick={() =>
							setSimulatedFailureNodeId(isSimulatedOrigin ? null : node.id)
						}
						className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
							isSimulatedOrigin
								? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
								: "border-rose-400/70 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
						}`}
					>
						{isSimulatedOrigin ? (
							<>
								<RotateCcw className="h-3.5 w-3.5" />
								<span>Restaurar Nó</span>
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

			{/* Corpo com scroll */}
			<div className="flex-1 overflow-y-auto p-4">
				{drawerTab === "docs" ? (
					<div>
						<div className="mb-3 flex items-center justify-between text-[10px] tracking-wider text-slate-400 uppercase">
							<span>Fonte: {node.doc_path}</span>
							{docSource && (
								<span className="rounded border border-cyan-400/30 bg-cyan-950/50 px-1.5 py-0.5 text-cyan-300">
									UTF-8 ·{" "}
									{docSource === "live-api" ? "CONTROL PLANE" : "STATIC DOCS"}
								</span>
							)}
						</div>

						{docLoading && (
							<p className="text-xs text-cyan-300">
								Carregando documentação...
							</p>
						)}

						{docError && (
							<div className="rounded-lg border border-rose-400/50 bg-rose-950/40 p-3 text-xs text-rose-200">
								{docError}
							</div>
						)}

						{!docLoading && !docError && (
							<article>
								<ReactMarkdown
									remarkPlugins={[remarkGfm]}
									rehypePlugins={[rehypeSanitize]}
									components={MARKDOWN_COMPONENTS}
								>
									{docContent}
								</ReactMarkdown>
							</article>
						)}
					</div>
				) : (
					<div className="space-y-4 text-xs">
						{/* Telemetria SRE — Golden Signals */}
						<section className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5">
							<div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
								<Activity className="h-3.5 w-3.5 text-emerald-300" />
								<span>SRE Golden Signals</span>
							</div>
							<div className="grid grid-cols-3 gap-2 text-center">
								<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
									<div className="text-[10px] text-slate-400">
										TRÁFEGO (RPS)
									</div>
									<div className="mt-1 text-sm font-bold text-cyan-200">
										{node.metrics.rps ?? "-"}
									</div>
								</div>
								<div className="rounded border border-cyan-400/20 bg-[#061124] p-2">
									<div className="text-[10px] text-slate-400">LATÊNCIA p95</div>
									<div className="mt-1 text-sm font-bold text-cyan-200">
										{node.metrics.p95_ms !== null
											? `${node.metrics.p95_ms} ms`
											: "-"}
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
									<strong>Simular Queda</strong> para auditar a propagação de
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
														onClick={() => focusNode(edge.target, true)}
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
														onClick={() => focusNode(edge.source, true)}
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
											<strong>{simulatedFailureNodeId}</strong> (impacto
											contido).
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
															onClick={() => focusNode(impact.nodeId, true)}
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
														{impact.severity === "critical"
															? "CRÍTICO"
															: "DEGRADADO"}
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
				)}
			</div>
		</aside>
	);
}
