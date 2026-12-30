const REPO_BLOB_BASE = "https://github.com/jdanilocorrea/astrolabe/blob/main";

export interface SecurityEvidenceLink {
	label: string;
	path: string;
	url: string;
}

export interface SecurityControl {
	id: string;
	title: string;
	badge: string;
	description: string;
	evidence: SecurityEvidenceLink;
}

export interface SecurityPillar {
	id: string;
	title: string;
	subtitle: string;
	controls: SecurityControl[];
}

export interface CosignVerificationCommand {
	label: string;
	image: string;
	command: string;
}

export const SECURITY_HIGHLIGHTS: { label: string; value: string }[] = [
	{ label: "Trivy Gate", value: "0 CRIT / HIGH" },
	{ label: "Actions Pinning", value: "SHA-40 + zizmor" },
	{ label: "Runtime OCI", value: "Rootless · RO" },
	{ label: "Assinatura", value: "Cosign OIDC" },
];

export const SECURITY_PILLARS: SecurityPillar[] = [
	{
		id: "supply-chain",
		title: "CI/CD & Supply Chain",
		subtitle:
			"Pipeline auditado com menor privilégio e atestação criptográfica",
		controls: [
			{
				id: "actions-hardening",
				title: "Permissions {} + SHA-40 + zizmor --pedantic",
				badge: "CI HARDENED",
				description:
					"Todos os workflows rodam com permissions: {} na raiz, permissões granulares por job, Actions pinadas por SHA imutável de 40 caracteres e auditoria estrita zizmor --pedantic.",
				evidence: {
					label: "ci-secops.yml",
					path: ".github/workflows/ci-secops.yml",
					url: `${REPO_BLOB_BASE}/.github/workflows/ci-secops.yml`,
				},
			},
			{
				id: "gitleaks-trivy",
				title: "Gitleaks + Trivy (CRITICAL/HIGH Blocking)",
				badge: "SHIFT-LEFT",
				description:
					"Varredura de segredos com Gitleaks redacted e bloqueio automático de build OCI caso o Trivy encontre vulnerabilidades CRITICAL ou HIGH corrigíveis.",
				evidence: {
					label: "Trivy & Gitleaks jobs",
					path: ".github/workflows/ci-secops.yml",
					url: `${REPO_BLOB_BASE}/.github/workflows/ci-secops.yml`,
				},
			},
			{
				id: "sbom-cosign",
				title: "SBOM SPDX (Syft) + Sigstore Cosign OIDC",
				badge: "KEYLESS",
				description:
					"Geração automática de SBOM em formato SPDX JSON com Syft e assinatura/atestação keyless via OIDC do GitHub Actions em digests imutáveis no GHCR.",
				evidence: {
					label: "Supply Chain job",
					path: ".github/workflows/ci-secops.yml",
					url: `${REPO_BLOB_BASE}/.github/workflows/ci-secops.yml`,
				},
			},
		],
	},
	{
		id: "containers-quadlets",
		title: "Hardening OCI & Podman Quadlets",
		subtitle: "Superfície mínima em Fedora 45 (SELinux) e Apple Silicon 8 GiB",
		controls: [
			{
				id: "python-runtime",
				title: "Fedora 45 Minimal sem pip/setuptools/wheel",
				badge: "PYTHON 3.14",
				description:
					"Build multi-stage via uv --frozen com bytecode compilado e remoção explícita de empacotadores (pip, setuptools, wheel) no runtime da API.",
				evidence: {
					label: "backend/Containerfile",
					path: "backend/Containerfile",
					url: `${REPO_BLOB_BASE}/backend/Containerfile`,
				},
			},
			{
				id: "nginx-rootless",
				title: "Alpine 3.24 + Nginx UID 10001 + CSP Estrita",
				badge: "UID 10001",
				description:
					"UI servida em Nginx não-root com Content-Security-Policy default-src 'self', X-Frame-Options: DENY, nosniff, Referrer-Policy e validação nginx -t em --read-only.",
				evidence: {
					label: "frontend/nginx.conf",
					path: "frontend/nginx.conf",
					url: `${REPO_BLOB_BASE}/frontend/nginx.conf`,
				},
			},
			{
				id: "quadlets-ro",
				title: "ReadOnly=true · DropCapability=ALL · MemoryMax",
				badge: "QUADLETS",
				description:
					"Units systemd rootless na rede privada vanguard-net com filesystem somente leitura, tmpfs noexec/nosuid, NoNewPrivileges=true e limites estritos de RAM (256M/64M).",
				evidence: {
					label: "astrolabe-api.container",
					path: "deploy/quadlets/astrolabe-api.container",
					url: `${REPO_BLOB_BASE}/deploy/quadlets/astrolabe-api.container`,
				},
			},
		],
	},
	{
		id: "data-and-aiops",
		title: "Zero-Leak Dual-Mode & AIOps Read-Only",
		subtitle: "Separação rígida entre vitrine pública e telemetria interna",
		controls: [
			{
				id: "probe-sanitization",
				title: "Exclusão garantida de probe_url no snapshot público",
				badge: "ZERO-LEAK",
				description:
					"Contrato Pydantic v2 marca probe_url com exclude=True e o CI valida com grep que nenhum endpoint interno vaza em topology.json ou no GitHub Pages.",
				evidence: {
					label: "schemas.py",
					path: "backend/src/astrolabe_api/schemas.py",
					url: `${REPO_BLOB_BASE}/backend/src/astrolabe_api/schemas.py`,
				},
			},
			{
				id: "xss-and-cache",
				title: "Sanitização Markdown (rehype-sanitize) + TTL Lock",
				badge: "DEFENSE IN DEPTH",
				description:
					"Renderização de docs protegida contra XSS com rehype-sanitize, proteção contra path traversal por regex e cache TTL em memória com asyncio.Lock protegendo o VictoriaMetrics.",
				evidence: {
					label: "collector.py",
					path: "backend/src/astrolabe_api/collector.py",
					url: `${REPO_BLOB_BASE}/backend/src/astrolabe_api/collector.py`,
				},
			},
		],
	},
];

export const COSIGN_COMMANDS: CosignVerificationCommand[] = [
	{
		label: "astrolabe-api:latest",
		image: "ghcr.io/jdanilocorrea/astrolabe-api:latest",
		command: [
			"cosign verify \\",
			'  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\',
			'  --certificate-identity-regexp "^https://github\\.com/jdanilocorrea/astrolabe/\\.github/workflows/ci-secops\\.yml@refs/heads/main$" \\',
			"  ghcr.io/jdanilocorrea/astrolabe-api:latest",
		].join("\n"),
	},
	{
		label: "astrolabe-ui:latest",
		image: "ghcr.io/jdanilocorrea/astrolabe-ui:latest",
		command: [
			"cosign verify \\",
			'  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\',
			'  --certificate-identity-regexp "^https://github\\.com/jdanilocorrea/astrolabe/\\.github/workflows/ci-secops\\.yml@refs/heads/main$" \\',
			"  ghcr.io/jdanilocorrea/astrolabe-ui:latest",
		].join("\n"),
	},
];
