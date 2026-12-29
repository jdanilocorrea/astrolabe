import {
	Briefcase,
	Code2,
	ExternalLink,
	GitBranch,
	Globe,
	GraduationCap,
	Layers,
	MapPin,
	User,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PROFILE_DATA } from "../../data/profile";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

type ProfileTab = "summary" | "experience" | "education" | "stack";

const TABS: {
	id: ProfileTab;
	label: string;
	icon: typeof User;
}[] = [
	{ id: "summary", label: "Resumo", icon: User },
	{ id: "experience", label: "Experiência", icon: Briefcase },
	{ id: "education", label: "Formação", icon: GraduationCap },
	{ id: "stack", label: "Stack", icon: Layers },
];

export function ProfileDrawer() {
	const profileDrawerOpen = useAstrolabeStore((s) => s.profileDrawerOpen);
	const closeProfileDrawer = useAstrolabeStore((s) => s.closeProfileDrawer);
	const [activeTab, setActiveTab] = useState<ProfileTab>("summary");
	const [avatarFailed, setAvatarFailed] = useState(false);

	useEffect(() => {
		if (!profileDrawerOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") closeProfileDrawer();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [profileDrawerOpen, closeProfileDrawer]);

	if (!profileDrawerOpen) return null;

	return (
		<>
			<button
				type="button"
				aria-label="Fechar painel de perfil e currículo"
				onClick={closeProfileDrawer}
				className="fixed inset-0 z-40 bg-[#02050d]/65 backdrop-blur-xs"
			/>

			<aside
				aria-label={`Perfil profissional e currículo de ${PROFILE_DATA.name}`}
				className="cyber-panel fixed top-[7.85rem] bottom-4 left-4 z-50 flex w-[34rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl text-cyan-50 select-text"
			>
				{/* Cabecalho do Perfil */}
				<div className="border-b border-cyan-400/30 bg-[#061224]/95 p-4">
					<div className="flex items-start justify-between gap-3">
						<div className="flex items-center gap-3">
							<div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-500/25 via-[#07152a] to-fuchsia-500/25 ring-2 ring-cyan-400/80 shadow-[0_0_16px_rgba(0,240,255,0.35)]">
								{!avatarFailed ? (
									<img
										src={PROFILE_DATA.avatarUrl}
										alt={PROFILE_DATA.name}
										onError={() => setAvatarFailed(true)}
										className="h-full w-full object-cover"
									/>
								) : (
									<span className="text-base font-bold tracking-wider text-cyan-200">
										{PROFILE_DATA.initials}
									</span>
								)}
							</div>

							<div className="min-w-0">
								<p className="text-[10px] font-semibold tracking-[0.2em] text-fuchsia-300 uppercase">
									Portfólio Profissional
								</p>
								<h2 className="mt-0.5 text-base font-bold tracking-wide text-cyan-200">
									{PROFILE_DATA.name}
								</h2>
								<p className="mt-0.5 text-[11px] leading-snug text-slate-200">
									{PROFILE_DATA.headline}
								</p>
								<p className="mt-1 flex items-center gap-1 text-[10px] text-cyan-300/80">
									<MapPin className="h-3 w-3 shrink-0 text-fuchsia-300" />
									<span>{PROFILE_DATA.location}</span>
								</p>
							</div>
						</div>

						<button
							type="button"
							onClick={closeProfileDrawer}
							className="cyber-magenta-btn shrink-0 rounded-lg p-1.5"
							aria-label="Fechar perfil e currículo"
						>
							<X className="h-4 w-4" />
						</button>
					</div>

					{/* Links publicos externos */}
					<div className="mt-3 flex flex-wrap items-center gap-2">
						{PROFILE_DATA.links.map((link) => (
							<a
								key={link.id}
								href={link.url}
								target="_blank"
								rel="noopener noreferrer"
								className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
									link.id === "linkedin"
										? "border-cyan-400/65 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
										: "border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25"
								}`}
							>
								<Code2 className="h-3.5 w-3.5" />
								<span>{link.label}</span>
								<span className="hidden text-[10px] opacity-80 sm:inline">
									({link.handle})
								</span>
								<ExternalLink className="h-3 w-3 opacity-80" />
							</a>
						))}
					</div>

					{/* Navegacao de secoes */}
					<div
						role="tablist"
						aria-label="Seções do currículo"
						className="mt-3 flex flex-wrap gap-1.5"
					>
						{TABS.map((tab) => {
							const Icon = tab.icon;
							const active = activeTab === tab.id;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setActiveTab(tab.id)}
									className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
										active
											? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
											: "border-cyan-400/25 bg-slate-950/50 text-slate-400 hover:text-cyan-200"
									}`}
								>
									<Icon className="h-3.5 w-3.5" />
									<span>{tab.label}</span>
								</button>
							);
						})}
					</div>
				</div>

				{/* Conteudo com scroll */}
				<div className="flex-1 overflow-y-auto p-4 text-xs">
					{activeTab === "summary" && (
						<div className="space-y-4">
							<section className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5">
								<h3 className="mb-2 text-[11px] font-bold tracking-[0.16em] text-fuchsia-300 uppercase">
									Sobre
								</h3>
								<div className="space-y-2.5 text-xs leading-relaxed text-slate-200">
									{PROFILE_DATA.summary.map((paragraph) => (
										<p key={paragraph.slice(0, 32)}>{paragraph}</p>
									))}
								</div>
							</section>

							<section className="rounded-lg border border-cyan-400/25 bg-[#061124]/80 p-3.5">
								<h3 className="mb-2 text-[11px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
									Sobre o Projeto Astrolabe
								</h3>
								<p className="text-[11px] leading-relaxed text-slate-300">
									Este visualizador interativo 2D/3D em WebGL demonstra minha
									arquitetura de referência em{" "}
									<strong className="text-cyan-200">
										DevSecOps, SRE e AIOps
									</strong>
									: containers Podman rootless com Quadlets, hardening de supply
									chain (Trivy, Syft SBOM, Cosign OIDC) e observabilidade Live
									Ops.
								</p>
								<div className="mt-3 flex flex-wrap gap-2">
									<a
										href={PROFILE_DATA.project.repositoryUrl}
										target="_blank"
										rel="noopener noreferrer"
										className="flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-950/50 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 transition hover:bg-cyan-900/60"
									>
										<GitBranch className="h-3 w-3" />
										<span>Repositório GitHub</span>
										<ExternalLink className="h-3 w-3 opacity-80" />
									</a>
									<a
										href={PROFILE_DATA.project.livePageUrl}
										target="_blank"
										rel="noopener noreferrer"
										className="flex items-center gap-1.5 rounded-lg border border-fuchsia-400/45 bg-fuchsia-950/40 px-2.5 py-1 text-[10px] font-semibold text-fuchsia-200 transition hover:bg-fuchsia-900/50"
									>
										<Globe className="h-3 w-3" />
										<span>Página do Projeto</span>
										<ExternalLink className="h-3 w-3 opacity-80" />
									</a>
								</div>
								<p className="mt-2 font-mono text-[10px] break-all text-slate-400">
									SSH: {PROFILE_DATA.project.repositorySsh}
								</p>
							</section>
						</div>
					)}

					{activeTab === "experience" && (
						<ol className="space-y-3">
							{PROFILE_DATA.experience.map((exp) => (
								<li
									key={`${exp.company}-${exp.period}`}
									className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5"
								>
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<h3 className="text-sm font-bold text-cyan-200">
											{exp.company}
										</h3>
										<span className="rounded border border-cyan-400/35 bg-cyan-950/60 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
											{exp.duration}
										</span>
									</div>
									<p className="mt-1 text-[11px] font-semibold text-fuchsia-300">
										{exp.role} · {exp.employmentType}
									</p>
									<p className="mt-1 text-[10px] text-slate-400">
										{exp.period} · {exp.location}
									</p>
									{exp.highlight && (
										<p className="mt-2 border-t border-cyan-400/20 pt-2 text-[11px] leading-relaxed text-slate-200">
											{exp.highlight}
										</p>
									)}
								</li>
							))}
						</ol>
					)}

					{activeTab === "education" && (
						<ol className="space-y-3">
							{PROFILE_DATA.education.map((edu) => (
								<li
									key={`${edu.institution}-${edu.period}`}
									className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5"
								>
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<h3 className="text-xs font-bold text-cyan-200">
											{edu.institution}
										</h3>
										<span className="text-[10px] text-fuchsia-300">
											{edu.period}
										</span>
									</div>
									<p className="mt-1 text-[11px] text-slate-200">
										{edu.degree}
									</p>
								</li>
							))}
						</ol>
					)}

					{activeTab === "stack" && (
						<div className="space-y-3">
							{PROFILE_DATA.skillCategories.map((category) => (
								<section
									key={category.title}
									className="rounded-lg border border-cyan-400/30 bg-slate-950/65 p-3.5"
								>
									<h3 className="mb-2 text-[11px] font-bold tracking-[0.14em] text-fuchsia-300 uppercase">
										{category.title}
									</h3>
									<div className="flex flex-wrap gap-1.5">
										{category.items.map((item) => (
											<span
												key={item}
												className="rounded border border-cyan-400/35 bg-[#061124] px-2 py-0.5 text-[11px] text-cyan-100"
											>
												{item}
											</span>
										))}
									</div>
								</section>
							))}
						</div>
					)}
				</div>
			</aside>
		</>
	);
}
