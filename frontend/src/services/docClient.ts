interface ApiDocPayload {
	slug: string;
	doc_path: string;
	content: string;
}

export interface LoadedDocument {
	content: string;
	source: "live-api" | "static-docs";
}

function extractSlug(docPath: string): string {
	return docPath.replace(/^docs\//, "").replace(/\.md$/, "");
}

export async function fetchMarkdownDocument(
	docPath: string,
): Promise<LoadedDocument> {
	const dataMode = import.meta.env.VITE_DATA_MODE ?? "auto";

	if (dataMode !== "static") {
		const slug = extractSlug(docPath);
		const apiBase = import.meta.env.VITE_API_BASE_URL ?? "";

		try {
			const controller = new AbortController();
			const timer = window.setTimeout(() => controller.abort(), 1500);
			try {
				const apiResp = await fetch(
					`${apiBase}/api/docs/${encodeURIComponent(slug)}`,
					{
						signal: controller.signal,
						headers: { Accept: "application/json" },
					},
				);
				if (apiResp.ok) {
					const data = (await apiResp.json()) as ApiDocPayload;
					return { content: data.content, source: "live-api" };
				}
			} finally {
				window.clearTimeout(timer);
			}
		} catch {
			// Fallback para arquivo estatico em docs/*.md
		}
	}

	const staticResp = await fetch(`${import.meta.env.BASE_URL}${docPath}`);
	if (!staticResp.ok) {
		throw new Error(
			`Documento ${docPath} indisponível (HTTP ${staticResp.status})`,
		);
	}

	// Decodificacao explicita UTF-8 evita mojibake quando o servidor omite charset
	const buffer = await staticResp.arrayBuffer();
	const content = new TextDecoder("utf-8").decode(buffer);
	return { content, source: "static-docs" };
}
