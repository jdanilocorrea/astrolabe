import {
	Check,
	Copy,
	ExternalLink,
	Lock,
	ShieldCheck,
	Terminal,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
	COSIGN_COMMANDS,
	SECURITY_HIGHLIGHTS,
	SECURITY_PILLARS,
} from "../../data/securityPosture";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

export function SecurityDrawer() {
	const securityDrawerOpen = useAstrolabeStore((s) => s.securityDrawerOpen);
	const closeSecurityDrawer = useAstrolabeStore((s) => s.closeSecurityDrawer);
	const [selectedImageIdx, setSelectedImageIdx] = useState(0);
	const [copied, setCopied] = useState(false);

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
				aria-label="Fechar painel DevSecOps e Supply Chain"
				onClick={closeSecurityDrawer}
				className="fixed inset-0 z-40 bg-[#02050d]/65 backdrop-blur-xs"
			/>

			<aside
				aria-label="Postura DevSecOps e Supply Chain do Astrolabe"
				className="cyber-panel fixed top-[7.85rem] right-4 bottom-4 z-50 flex w-[36rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl text-cyan-50 select-text"
			>
				{/* Cabecalho */}
				<div className="border-b border-cyan-400/30 bg-[#061224]/95 p-4">
					<div className="flex items-start justify-between gap-3">
						<div>
							<div className="flex items-center gap-2">
								<ShieldCheck className="h-4 w-4 text-emerald-300" />
								<p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-300 uppercase">
									Verifiable Security Posture
								</p>
							</div>
							<h2 className="mt-1 text-base font-bold tracking-wide text-cyan-200">
								DevSecOps &amp; Supply Chain
							</h2>
							<p className="mt-0.5 text-[11px] text-slate-300">
								Controles reais aplicados neste repositório, auditáveis no
								GitHub e verificáveis criptograficamente.
							</p>
						</div>

						<button
							type="button"
							onClick={closeSecurityDrawer}
							className="cyber-magenta-btn shrink-0 rounded-lg p-1.5"
							aria-label="Fechar painel DevSecOps"
						>
							<X className="h-4 w-4" />
						</button>
					</div>

					{/* Faixa de indicadores chave */}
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
				</div>

				{/* Corpo com scroll */}
				<div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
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
				</div>
			</aside>
		</>
	);
}
