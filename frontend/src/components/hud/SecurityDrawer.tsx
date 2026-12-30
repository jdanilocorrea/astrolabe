import {
	Check,
	Coins,
	Copy,
	Cpu,
	ExternalLink,
	Lock,
	ShieldCheck,
	Terminal,
	TrendingDown,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
	COSIGN_COMMANDS,
	SECURITY_HIGHLIGHTS,
	SECURITY_PILLARS,
} from "../../data/securityPosture";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";
import { formatMemoryMb, formatUsd, summarizeFinOps } from "../../utils/finops";

export function SecurityDrawer() {
	const topology = useAstrolabeStore((s) => s.topology);
	const securityDrawerOpen = useAstrolabeStore((s) => s.securityDrawerOpen);
	const governanceTab = useAstrolabeStore((s) => s.governanceTab);
	const closeSecurityDrawer = useAstrolabeStore((s) => s.closeSecurityDrawer);
	const setGovernanceTab = useAstrolabeStore((s) => s.setGovernanceTab);
	const focusNode = useAstrolabeStore((s) => s.focusNode);

	const [selectedImageIdx, setSelectedImageIdx] = useState(0);
	const [copied, setCopied] = useState(false);

	const finops = useMemo(
		() => summarizeFinOps(topology?.nodes ?? []),
		[topology],
	);

	const nodesByCloudCost = useMemo(
		() =>
			[...(topology?.nodes ?? [])]
				.filter((n) => n.resources != null)
				.sort(
					(a, b) =>
						(b.resources?.monthly_cloud_equiv_usd ?? 0) -
						(a.resources?.monthly_cloud_equiv_usd ?? 0),
				),
		[topology],
	);

	useEffect(() => {
		if (!securityDrawerOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") closeSecurityDrawer();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [securityDrawerOpen, closeSecurityDrawer]);

	if (!securityDrawerOpen) return null;

	const activeCosign = COSIGN_COMMANDS[selectedImageIdx] ?? COSIGN_COMMANDS[0];

	const handleCopyCosign = async () => {
		try {
			await navigator.clipboard.writeText(activeCosign.command);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			// Clipboard indisponivel
		}
	};

	return (
		<>
			<button
				type="button"
				aria-label="Fechar painel DevSecOps e FinOps"
				onClick={closeSecurityDrawer}
				className="fixed inset-0 z-40 bg-[#02050d]/65 backdrop-blur-xs"
			/>

			<aside
				aria-label="Governança DevSecOps, Supply Chain e FinOps do Astrolabe"
				className="cyber-panel fixed top-[7.85rem] right-4 bottom-4 z-50 flex w-[36rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl text-cyan-50 select-text"
			>
				{/* Cabecalho */}
				<div className="border-b border-cyan-400/30 bg-[#061224]/95 p-4">
					<div className="flex items-start justify-between gap-3">
						<div>
							<div className="flex items-center gap-2">
								{governanceTab === "secops" ? (
									<ShieldCheck className="h-4 w-4 text-emerald-300" />
								) : (
									<Coins className="h-4 w-4 text-yellow-300" />
								)}
								<p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-300 uppercase">
									{governanceTab === "secops"
										? "Verifiable Security Posture"
										: "FinOps & Resource Efficiency"}
								</p>
							</div>
							<h2 className="mt-1 text-base font-bold tracking-wide text-cyan-200">
								{governanceTab === "secops"
									? "DevSecOps & Supply Chain"
									: "FinOps & Resource Footprint"}
							</h2>
							<p className="mt-0.5 text-[11px] text-slate-300">
								{governanceTab === "secops"
									? "Controles reais aplicados neste repositório, auditáveis no GitHub e verificáveis criptograficamente."
									: "Orçamento real de memória/CPU dos Quadlets comparado ao equivalente gerenciado em cloud (AWS/GCP)."}
							</p>
						</div>

						<button
							type="button"
							onClick={closeSecurityDrawer}
							className="cyber-magenta-btn shrink-0 rounded-lg p-1.5"
							aria-label="Fechar painel de governança"
						>
							<X className="h-4 w-4" />
						</button>
					</div>

					{/* Abas SecOps / FinOps */}
					<div
						role="tablist"
						aria-label="Abas de governança"
						className="mt-3 flex flex-wrap gap-1.5"
					>
						<button
							type="button"
							role="tab"
							aria-selected={governanceTab === "secops"}
							onClick={() => setGovernanceTab("secops")}
							className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
								governanceTab === "secops"
									? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
									: "border-cyan-400/25 bg-slate-950/50 text-slate-400 hover:text-emerald-200"
							}`}
						>
							<ShieldCheck className="h-3.5 w-3.5" />
							<span>DevSecOps &amp; Supply Chain</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={governanceTab === "finops"}
							onClick={() => setGovernanceTab("finops")}
							className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
								governanceTab === "finops"
									? "border-yellow-300 bg-yellow-400/20 text-yellow-100"
									: "border-cyan-400/25 bg-slate-950/50 text-slate-400 hover:text-yellow-200"
							}`}
						>
							<Coins className="h-3.5 w-3.5" />
							<span>FinOps &amp; Footprint</span>
						</button>
					</div>

					{/* Faixa de KPIs */}
					{governanceTab === "secops" ? (
						<div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
							{SECURITY_HIGHLIGHTS.map((item) => (
								<div
									key={item.label}
									className="rounded-lg border border-cyan-400/25 bg-slate-950/70 px-2.5 py-1.5"
								>
									<div className="text-[9px] tracking-wider text-slate-400 uppercase">
										{item.label}
									</div>
									<div className="mt-0.5 text-[11px] font-bold text-emerald-300">
										{item.value}
									</div>
								</div>
							))}
						</div>
					) : (
						<div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
							<div className="rounded-lg border border-cyan-400/25 bg-slate-950/70 px-2.5 py-1.5">
								<div className="text-[9px] tracking-wider text-slate-400 uppercase">
									RAM Ativa
								</div>
								<div className="mt-0.5 text-[11px] font-bold text-cyan-200">
									{formatMemoryMb(finops.activeMemoryMaxMb)}
								</div>
							</div>
							<div className="rounded-lg border border-cyan-400/25 bg-slate-950/70 px-2.5 py-1.5">
								<div className="text-[9px] tracking-wider text-slate-400 uppercase">
									Edge / Mês
								</div>
								<div className="mt-0.5 text-[11px] font-bold text-emerald-300">
									{formatUsd(finops.monthlyEdgeUsd)}
								</div>
							</div>
							<div className="rounded-lg border border-cyan-400/25 bg-slate-950/70 px-2.5 py-1.5">
								<div className="text-[9px] tracking-wider text-slate-400 uppercase">
									Cloud Equiv.
								</div>
								<div className="mt-0.5 text-[11px] font-bold text-yellow-200">
									{formatUsd(finops.monthlyCloudEquivUsd)}
								</div>
							</div>
							<div className="rounded-lg border border-emerald-400/45 bg-emerald-950/35 px-2.5 py-1.5">
								<div className="text-[9px] tracking-wider text-emerald-300 uppercase">
									Economia
								</div>
								<div className="mt-0.5 text-[11px] font-bold text-emerald-200">
									{formatUsd(finops.monthlySavingsUsd)} ({finops.savingsPct}%)
								</div>
							</div>
						</div>
					)}
				</div>

				{/* Corpo com scroll */}
				<div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
					{governanceTab === "secops" ? (
						<>
							{/* Verificacao criptografica copiavel */}
							<section className="rounded-lg border border-emerald-400/40 bg-emerald-950/15 p-3.5">
								<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
									<div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
										<Terminal className="h-3.5 w-3.5" />
										<span>Verificar Assinatura OCI (Cosign OIDC)</span>
									</div>

									<div className="flex items-center gap-1">
										{COSIGN_COMMANDS.map((entry, idx) => (
											<button
												key={entry.label}
												type="button"
												onClick={() => {
													setSelectedImageIdx(idx);
													setCopied(false);
												}}
												className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition ${
													selectedImageIdx === idx
														? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
														: "border-cyan-400/25 bg-slate-950/60 text-slate-400 hover:text-cyan-200"
												}`}
											>
												{entry.label}
											</button>
										))}
									</div>
								</div>

								<div className="overflow-hidden rounded-lg border border-cyan-400/30 bg-[#030712]">
									<div className="flex items-center justify-between border-b border-cyan-400/20 bg-[#061124] px-3 py-1.5">
										<span className="truncate font-mono text-[10px] text-cyan-300/85">
											{activeCosign.image}
										</span>
										<button
											type="button"
											onClick={() => void handleCopyCosign()}
											className="flex shrink-0 items-center gap-1 rounded border border-cyan-400/40 bg-[#071428] px-2 py-0.5 text-[10px] text-cyan-200 transition hover:bg-cyan-900/60"
											title="Copiar comando cosign verify"
										>
											{copied ? (
												<Check className="h-3 w-3 text-emerald-300" />
											) : (
												<Copy className="h-3 w-3" />
											)}
											<span>{copied ? "COPIADO" : "COPIAR"}</span>
										</button>
									</div>
									<pre className="overflow-x-auto p-3 font-mono text-[10px] leading-relaxed text-cyan-100">
										{activeCosign.command}
									</pre>
								</div>
							</section>

							{/* Pilares de Controles Verificaveis */}
							{SECURITY_PILLARS.map((pillar) => (
								<section
									key={pillar.id}
									className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5"
								>
									<div className="mb-2.5">
										<h3 className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-fuchsia-300 uppercase">
											<Lock className="h-3.5 w-3.5 text-cyan-300" />
											<span>{pillar.title}</span>
										</h3>
										<p className="mt-0.5 text-[10px] text-slate-400">
											{pillar.subtitle}
										</p>
									</div>

									<ul className="space-y-2.5">
										{pillar.controls.map((control) => (
											<li
												key={control.id}
												className="rounded-lg border border-cyan-400/20 bg-[#061124]/90 p-2.5"
											>
												<div className="flex flex-wrap items-center justify-between gap-2">
													<span className="text-[11px] font-semibold text-cyan-100">
														{control.title}
													</span>
													<span className="rounded border border-emerald-400/45 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-emerald-200 uppercase">
														{control.badge}
													</span>
												</div>
												<p className="mt-1 text-[11px] leading-relaxed text-slate-300">
													{control.description}
												</p>
												<div className="mt-2 flex items-center justify-between gap-2 border-t border-cyan-400/15 pt-1.5">
													<span className="truncate font-mono text-[10px] text-slate-400">
														{control.evidence.path}
													</span>
													<a
														href={control.evidence.url}
														target="_blank"
														rel="noopener noreferrer"
														className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-cyan-300 underline decoration-cyan-400/50 hover:text-cyan-100"
													>
														<span>Ver código</span>
														<ExternalLink className="h-3 w-3" />
													</a>
												</div>
											</li>
										))}
									</ul>
								</section>
							))}
						</>
					) : (
						<>
							{/* Visao agregada por namespace */}
							<section className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5">
								<div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-fuchsia-300 uppercase">
									<TrendingDown className="h-3.5 w-3.5 text-emerald-300" />
									<span>Custo &amp; Memória por Namespace</span>
								</div>

								<ul className="space-y-2.5">
									{finops.byNamespace.map((ns) => {
										const sharePct =
											finops.monthlyCloudEquivUsd > 0
												? Math.round(
														(ns.monthlyCloudEquivUsd /
															finops.monthlyCloudEquivUsd) *
															100,
													)
												: 0;
										return (
											<li
												key={ns.namespace}
												className="rounded-lg border border-cyan-400/20 bg-[#061124]/90 p-2.5"
											>
												<div className="flex flex-wrap items-center justify-between gap-2">
													<div>
														<span className="font-bold text-fuchsia-300">
															{ns.namespace}
														</span>
														<span className="ml-2 text-[10px] text-slate-400">
															{ns.serviceCount}{" "}
															{ns.serviceCount === 1 ? "serviço" : "serviços"} ·{" "}
															{formatMemoryMb(ns.activeMemoryMaxMb)} ativos
														</span>
													</div>
													<span className="rounded border border-emerald-400/45 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
														-{ns.savingsPct}% ({formatUsd(ns.monthlySavingsUsd)}
														/mês)
													</span>
												</div>

												<div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-300">
													<span>
														Edge:{" "}
														<strong className="text-emerald-300">
															{formatUsd(ns.monthlyEdgeUsd)}
														</strong>
													</span>
													<span>
														Equiv. Cloud:{" "}
														<strong className="text-yellow-200">
															{formatUsd(ns.monthlyCloudEquivUsd)}
														</strong>
													</span>
												</div>

												<div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
													<div
														className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
														style={{ width: `${Math.max(4, sharePct)}%` }}
													/>
												</div>
											</li>
										);
									})}
								</ul>
							</section>

							{/* Detalhamento por servico */}
							<section className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5">
								<div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-cyan-300 uppercase">
									<Cpu className="h-3.5 w-3.5 text-cyan-300" />
									<span>Orçamento por Serviço (Quadlets vs. Cloud)</span>
								</div>

								<ul className="space-y-1.5">
									{nodesByCloudCost.map((node) => {
										const res = node.resources;
										if (!res) return null;
										return (
											<li
												key={node.id}
												className="flex flex-wrap items-center justify-between gap-2 rounded border border-cyan-400/20 bg-[#061124] px-2.5 py-2"
											>
												<div className="min-w-0">
													<button
														type="button"
														onClick={() => focusNode(node.id, true)}
														className="font-semibold text-cyan-200 underline decoration-cyan-400/40 hover:text-cyan-100"
													>
														{node.name}
													</button>
													<div className="mt-0.5 text-[10px] text-slate-400">
														{res.cloud_equiv_label}
													</div>
												</div>
												<div className="text-right text-[10px]">
													<div className="font-semibold text-cyan-100">
														{formatMemoryMb(res.memory_max_mb)} · CPU{" "}
														{res.cpu_quota_pct}%
													</div>
													<div className="mt-0.5 text-slate-400">
														<span className="text-emerald-300">
															{formatUsd(res.monthly_edge_usd)}
														</span>{" "}
														vs.{" "}
														<span className="text-yellow-200">
															{formatUsd(res.monthly_cloud_equiv_usd)}
														</span>
													</div>
												</div>
											</li>
										);
									})}
								</ul>
							</section>

							<p className="rounded-lg border border-cyan-400/20 bg-[#061124]/70 px-3 py-2 text-[10px] leading-relaxed text-slate-400">
								<strong className="text-cyan-200">Nota FinOps:</strong> valores
								mensais estimam o custo marginal on-prem/edge (containers
								rootless com <code>MemoryMax</code> / <code>CPUQuota</code>{" "}
								reais dos Quadlets) frente a serviços gerenciados equivalentes
								em AWS/GCP. Nós offline (<code>ollama-inference</code>) não
								entram na RAM ativa.
							</p>
						</>
					)}
				</div>
			</aside>
		</>
	);
}
