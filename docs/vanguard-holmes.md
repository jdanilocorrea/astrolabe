# vanguard-holmes

Agente AIOps **HolmesGPT** empacotado em container *rootless* efêmero e *read-only*, conectado ao modelo **`gemini-3.8-flash`** (Free Tier) para triagem SRE e análise de causa raiz (RCA).

## Guardrails Inegociáveis
* **Modo estritamente Read-Only:** apenas `prometheus/metrics` habilitado apontando para `http://vanguard-vm:8428`
* **Superfície mínima:** `bash`, `kubernetes/*`, `podman` e `ssh` totalmente desativados/ausentes da imagem
* **Segredo protegido:** `GEMINI_API_KEY` injetada em tempo de execução via Podman Secret `vanguard_gemini_api_key`

## Decisão Arquitetural (ADR)
* **Por que AIOps estritamente Read-Only:** automação autônoma de escrita sem aprovação humana amplia o raio de impacto de incidentes. Restringir o agente a consultas PromQL entrega triagem rápida com risco zero de mutação acidental.
* **Eficiência FinOps:** execução sob demanda sobre o Free Tier do Gemini substitui inferência local instável em 6 GiB de VRAM com custo operacional zero.

## Execução Sob Demanda
~~~zsh
just aiops-ask "Resuma a saude e a latencia p95 da vanguard-api nos ultimos 15 minutos."
~~~

## Evidências & Código
* [topology/services.yaml](https://github.com/jdanilocorrea/astrolabe/blob/main/topology/services.yaml) — aresta `holmes-to-vm` (`PromQL Read-Only / 8428`)
* [frontend/src/components/docs/AIOpsPanel.tsx](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/src/components/docs/AIOpsPanel.tsx) — exibição estruturada de Golden Signals, RCA e *Blast Radius*
