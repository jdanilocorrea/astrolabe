import { ChevronUp } from "lucide-react";
import { useState } from "react";
import { PROFILE_DATA } from "../../data/profile";
import { useAstrolabeStore } from "../../store/useAstrolabeStore";

export function ProfileBadge() {
	const profileDrawerOpen = useAstrolabeStore((s) => s.profileDrawerOpen);
	const selectedNodeId = useAstrolabeStore((s) => s.selectedNodeId);
	const docDrawerOpen = useAstrolabeStore((s) => s.docDrawerOpen);
	const toggleProfileDrawer = useAstrolabeStore((s) => s.toggleProfileDrawer);
	const [avatarFailed, setAvatarFailed] = useState(false);

	// Em telas muito estreitas (< 640px), evita colisao com o SelectionCard no rodape
	const hideOnMobileCard = selectedNodeId !== null && !docDrawerOpen;

	return (
		<button
			type="button"
			onClick={toggleProfileDrawer}
			aria-label={`Abrir perfil e currículo de ${PROFILE_DATA.name}`}
			aria-expanded={profileDrawerOpen}
			className={`cyber-panel fixed bottom-4 left-4 z-30 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:border-cyan-300/80 hover:bg-[#09152b]/95 focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none ${
				hideOnMobileCard ? "hidden sm:flex" : "flex"
			} ${
				profileDrawerOpen
					? "border-fuchsia-400/80 shadow-[0_0_20px_rgba(255,31,122,0.3)]"
					: ""
			}`}
		>
			<span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-500/25 via-[#07152a] to-fuchsia-500/25 ring-2 ring-cyan-400/75 shadow-[0_0_12px_rgba(0,240,255,0.35)]">
				{!avatarFailed ? (
					<img
						src={PROFILE_DATA.avatarUrl}
						alt={PROFILE_DATA.name}
						onError={() => setAvatarFailed(true)}
						className="h-full w-full object-cover"
					/>
				) : (
					<span className="text-xs font-bold tracking-wider text-cyan-200">
						{PROFILE_DATA.initials}
					</span>
				)}
				<span
					aria-hidden="true"
					className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border border-[#050914] bg-emerald-400 shadow-[0_0_6px_rgba(77,255,158,0.85)]"
				/>
			</span>

			<span className="min-w-0">
				<span className="flex items-center gap-1.5">
					<span className="truncate text-xs font-bold tracking-wide text-cyan-100">
						{PROFILE_DATA.name}
					</span>
					<span className="rounded border border-fuchsia-400/50 bg-fuchsia-500/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-fuchsia-200 uppercase">
						Perfil &amp; CV
					</span>
				</span>
				<span className="mt-0.5 block truncate text-[10px] text-cyan-300/80">
					{PROFILE_DATA.shortHeadline}
				</span>
			</span>

			<ChevronUp
				className={`hidden h-3.5 w-3.5 shrink-0 text-cyan-300/75 transition-transform sm:block ${
					profileDrawerOpen ? "rotate-180 text-fuchsia-300" : ""
				}`}
			/>
		</button>
	);
}
