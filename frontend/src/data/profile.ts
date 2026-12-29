export interface ProfileLink {
	id: "linkedin" | "github";
	label: string;
	url: string;
	handle: string;
}

export interface ExperienceItem {
	company: string;
	role: string;
	employmentType: string;
	period: string;
	duration: string;
	location: string;
	highlight?: string;
}

export interface EducationItem {
	institution: string;
	degree: string;
	period: string;
}

export interface SkillCategory {
	title: string;
	items: string[];
}

export interface ProjectMetadata {
	repositoryUrl: string;
	repositorySsh: string;
	livePageUrl: string;
}

export interface PortfolioProfile {
	name: string;
	initials: string;
	headline: string;
	shortHeadline: string;
	location: string;
	avatarUrl: string;
	links: ProfileLink[];
	project: ProjectMetadata;
	summary: string[];
	experience: ExperienceItem[];
	education: EducationItem[];
	skillCategories: SkillCategory[];
}

export const PROFILE_DATA: PortfolioProfile = {
	name: "João D. C. Tavares",
	initials: "JT",
	headline: "DevOps Engineer | DevSecOps | SRE | Platform Engineer",
	shortHeadline: "DevOps · DevSecOps · SRE",
	location: "São Paulo, Brasil",
	avatarUrl: `${import.meta.env.BASE_URL}assets/profile-avatar.jpg`,
	links: [
		{
			id: "linkedin",
			label: "LinkedIn",
			url: "https://www.linkedin.com/in/jdcorreatavares/",
			handle: "in/jdcorreatavares",
		},
		{
			id: "github",
			label: "GitHub",
			url: "https://github.com/jdanilocorrea",
			handle: "@jdanilocorrea",
		},
	],
	project: {
		repositoryUrl: "https://github.com/jdanilocorrea/astrolabe",
		repositorySsh: "git@github.com:jdanilocorrea/astrolabe.git",
		livePageUrl: "https://jdanilocorrea.github.io/astrolabe/",
	},
	summary: [
		"Profissional de DevOps com sólida experiência em automação de infraestrutura, CI/CD, Infraestrutura como Código (IaC), observabilidade, segurança da informação e FinOps em ambientes cloud.",
		"Trajetória focada em soluções escaláveis, resilientes e economicamente eficientes: padronização de pipelines CI/CD, provisionamento automatizado de clusters Kubernetes com Terraform e observabilidade ponta a ponta (Prometheus, Grafana, Loki, Datadog), reduzindo tempo de deploy e otimizando custos em nuvem.",
		"Formação em Redes de Computadores e Telecomunicações, atuando de forma integrada entre desenvolvimento, operações, segurança e governança financeira da infraestrutura.",
	],
	experience: [
		{
			company: "Builders",
			role: "DevOps",
			employmentType: "Tempo integral",
			period: "jun. 2022 – nov. 2025",
			duration: "3 anos 6 meses",
			location: "São Paulo, Brasil",
		},
		{
			company: "Senai São Paulo",
			role: "DevOps",
			employmentType: "Tempo integral",
			period: "set. 2019 – nov. 2021",
			duration: "2 anos 3 meses",
			location: "São Paulo, Brasil",
		},
		{
			company: "Grupo Gelog",
			role: "DevOps",
			employmentType: "Tempo integral",
			period: "jan. 2019 – set. 2019",
			duration: "9 meses",
			location: "Santos",
			highlight:
				"Gerenciamento de pipelines em Jenkins, redes internas, infraestrutura e segurança da informação.",
		},
	],
	education: [
		{
			institution: "Impacta Tecnologia",
			degree: "Tecnólogo em Redes de Computadores",
			period: "ago. 2023 – dez. 2024",
		},
		{
			institution: "Universidade Católica de Santos",
			degree: "Redes de Computadores",
			period: "jan. 2022 – jun. 2023",
		},
		{
			institution: "Escola e Faculdade SENAI de Santos",
			degree: "Técnico em Redes de Computadores",
			period: "mar. 2020 – dez. 2021",
		},
		{
			institution: "ETEC - Escola Técnica Estadual de São Paulo",
			degree: "Ensino Técnico em Informática para Internet",
			period: "ago. 2008 – dez. 2009",
		},
	],
	skillCategories: [
		{
			title: "Cloud & FinOps",
			items: ["AWS", "GCP", "CloudFormation", "FinOps", "Otimização de Custos"],
		},
		{
			title: "Containers & IaC",
			items: [
				"Kubernetes",
				"Terraform",
				"Podman (Rootless/Quadlets)",
				"Docker",
				"Docker Compose",
			],
		},
		{
			title: "CI/CD & DevSecOps",
			items: [
				"GitHub Actions",
				"GitLab",
				"Jenkins",
				"Segurança da Informação",
				"Supply Chain (Trivy/Syft/Cosign)",
			],
		},
		{
			title: "Observabilidade & SRE",
			items: [
				"Prometheus",
				"Grafana",
				"Loki",
				"Datadog",
				"Redes de Computadores",
			],
		},
		{
			title: "Código & Dados",
			items: [
				"Python",
				"Linux",
				"PostgreSQL",
				"MySQL",
				"SQL",
				"TypeScript/JavaScript",
				"Java",
				"Kotlin",
			],
		},
	],
};
