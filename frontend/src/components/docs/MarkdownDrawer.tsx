import {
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
import { getEffectiveStatus } from "../../utils/blastRadius";
import { STATUS_THEME } from "../../utils/statusTheme";
import { AIOpsPanel } from "./AIOpsPanel";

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
	const blastImpacts = useAstrolabeStore((s) => s.blastImpacts);
	const closeDocDrawer = useAstrolabeStore((s) => s.closeDocDrawer);
	const setDrawerTab = useAstrolabeStore((s) => s.setDrawerTab);
	const setSimulatedFailureNodeId = useAstrolabeStore(
		(s) => s.setSimulatedFailureNodeId,
	);
	const openSecurityDrawer = useAstrolabeStore((s) => s.openSecurityDrawer);
	const focusNode = useAstrolabeStore((s) => s.focusNode);

	const [docContent, setDocContent] = useState<string>("");
	const [docSource, setDocSource] = useState<"live-api" | "static-docs" | null>(
		null,
	);
	const [docLoading, setDocLoading] = useState(false);
	const [docError, setDocError] = useState<string | null>(null);
	const [linkCopied, setLinkCopied] = useState(false);

	const node = topology?.nodes.find((n) => n.id === selectedNodeId) ?? null;
	const nodeDocPath = node?.doc_path ?? null;

	const { outboundEdges, inboundEdges } = useMemo(() => {
		if (!topology || !node) {
			return { outboundEdges: [], inboundEdges: [] };
		}
		return {
			outboundEdges: topology.edges.filter((e) => e.source === node.id),
			inboundEdges: topology.edges.filter((e) => e.target === node.id),
		};
	}, [topology, node]);

	useEffect(() => {
		if (!docDrawerOpen || !nodeDocPath) return;
		let cancelled = false;
		setDocLoading(true);
		setDocError(null);

		void fetchMarkdownDocument(nodeDocPath)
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
	}, [docDrawerOpen, nodeDocPath]);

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
					<AIOpsPanel
						node={node}
						outboundEdges={outboundEdges}
						inboundEdges={inboundEdges}
						simulatedFailureNodeId={simulatedFailureNodeId}
						isSimulatedOrigin={isSimulatedOrigin}
						cascadeList={cascadeList}
						onFocusNode={focusNode}
						onToggleSimulation={() =>
							setSimulatedFailureNodeId(isSimulatedOrigin ? null : node.id)
						}
						onOpenFinOps={() => openSecurityDrawer("finops")}
					/>
				)}
			</div>
		</aside>
	);
}
