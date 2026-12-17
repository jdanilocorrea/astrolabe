# vanguard-holmes

Agente AIOps **HolmesGPT** empacotado em container *rootless* efêmero e *read-only*, conectado ao modelo **`gemini-3.8-flash`** (Free Tier) para triagem SRE e análise de causa raiz (RCA).

## Guardrails Inegociáveis
* **Modo estritamente Read-Only:** apenas `prometheus/metrics` habilitado apontando para `http://vanguard-vm:8428`
* **Superfície mínima:** `bash`, `kubernetes/*`, `podman` e `ssh` totalmente desativados/ausentes da imagem
* **Segredo protegido:** `GEMINI_API_KEY` injetada em tempo de execução via Podman Secret `vanguard_gemini_api_key`

## Execução Sob Demanda
~~~zsh
just aiops-ask "Resuma a saude e a latencia p95 da vanguard-api nos ultimos 15 minutos."
~~~
