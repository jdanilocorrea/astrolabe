export type TourActionKind = "docs" | "aiops" | "secops";

export interface TourStep {
	id: string;
	nodeId: string;
	pillar: string;
	title: string;
	description: string;
	highlights: string[];
	actionLabel: string;
	actionKind: TourActionKind;
}

export const GUIDED_TOUR_STEPS: TourStep[] = [
	{
		id: "edge-security",
		nodeId: "astrolabe-ui",
		pillar: "01 · Edge & Segurança",
		title: "Arquitetura Dual-Mode Zero-Leak",
		description:
			"A interface WebGL roda estaticamente no GitHub Pages (snapshot sanitizado sem probe_url) e em modo Live Ops via Nginx Alpine 3.24 rootless (UID 10001), com CSP estrita e ReadOnly=true.",
		highlights: [
			"Nginx UID 10001",
			"CSP default-src 'self'",
			"Zero-Leak Snapshot",
		],
		actionLabel: "Ler docs do Edge",
		actionKind: "docs",
	},
	{
		id: "core-observability",
		nodeId: "vanguard-api",
		pillar: "02 · Core & Observabilidade OTel",
		title: "Golden Signals com OpenTelemetry & VictoriaMetrics",
		description:
			"O núcleo combina Python 3.14, FastAPI e motor nativo Rust/PyO3 emitindo métricas OTLP para o OpenTelemetry Collector e VictoriaMetrics, protegidos por cache TTL com asyncio.Lock no Control Plane.",
		highlights: [
			"Python 3.14 + Rust PyO3",
			"OTLP -> VictoriaMetrics",
			"TTL Cache + Lock",
		],
		actionLabel: "Abrir AIOps & Métricas",
		actionKind: "aiops",
	},
	{
		id: "incident-aiops",
		nodeId: "ollama-inference",
		pillar: "03 · Incidente & AIOps Read-Only",
		title: "Trade-off Real de Engenharia & RCA Seguro",
		description:
			"O nó ollama-inference permanece offline por decisão documentada (limite de 6 GiB VRAM na RTX 2060 para tool-calling PromQL). O diagnóstico migrou para o vanguard-holmes em modo estritamente read-only.",
		highlights: ["RCA Documentado", "HolmesGPT Read-Only", "Blast Radius"],
		actionLabel: "Ver Diagnóstico RCA",
		actionKind: "aiops",
	},
	{
		id: "supply-chain-finops",
		nodeId: "macos-m2-edge",
		pillar: "04 · Supply Chain & Multi-OS FinOps",
		title: "Hardening Verificável & Eficiência em 8 GiB RAM",
		description:
			"Orçamentos estritos de memória (MemoryMax 256M/64M) para paridade Fedora 45 + Apple Silicon M2, com pipeline CI/CD pinado por SHA-40, zizmor --pedantic, Trivy, SBOM Syft e assinatura Cosign OIDC.",
		highlights: [
			"MemoryMax 256M / 64M",
			"Trivy 0 CRIT/HIGH",
			"Sigstore Cosign OIDC",
		],
		actionLabel: "Auditar DevSecOps",
		actionKind: "secops",
	},
];
