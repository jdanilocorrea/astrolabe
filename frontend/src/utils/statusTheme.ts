import type { ServiceStatus } from "../types/topology";

export interface StatusStyle {
	label: string;
	borderHex: string;
	glowHex: string;
	coreTintHex: string;
	badgeClass: string;
	filterActiveClass: string;
	pulseSpeed: number;
	minOpacity: number;
	maxOpacity: number;
}

export const SERVICE_STATUS_ORDER: ServiceStatus[] = [
	"healthy",
	"building",
	"error",
];

export const STATUS_THEME: Record<ServiceStatus, StatusStyle> = {
	healthy: {
		label: "HEALTHY",
		borderHex: "#4dff9e",
		glowHex: "#22ff88",
		coreTintHex: "#0b2a22",
		badgeClass: "border-emerald-400/80 bg-emerald-500/15 text-emerald-300",
		filterActiveClass: "border-emerald-400 bg-emerald-500/25 text-emerald-200",
		pulseSpeed: 2.2,
		minOpacity: 0.55,
		maxOpacity: 1.0,
	},
	building: {
		label: "BUILDING",
		borderHex: "#ffe866",
		glowHex: "#ffd633",
		coreTintHex: "#2b240b",
		badgeClass: "border-yellow-300/80 bg-yellow-400/15 text-yellow-200",
		filterActiveClass: "border-yellow-300 bg-yellow-400/20 text-yellow-100",
		pulseSpeed: 4.4,
		minOpacity: 0.42,
		maxOpacity: 1.0,
	},
	error: {
		label: "ERROR",
		borderHex: "#ff4d73",
		glowHex: "#ff1f52",
		coreTintHex: "#310b16",
		badgeClass: "border-rose-400/90 bg-rose-500/20 text-rose-200",
		filterActiveClass: "border-rose-400 bg-rose-500/25 text-rose-100",
		pulseSpeed: 7.5,
		minOpacity: 0.35,
		maxOpacity: 1.0,
	},
};
