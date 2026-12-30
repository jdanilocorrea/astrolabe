# ollama-inference

Serviço local de inferência **Ollama** na rede isolada `ai-net`, atualmente **offline (`error`)** por decisão arquitetural documentada.

## Análise de Causa Raiz (RCA)
* **Sintoma:** serviço parado e indisponível para chamadas de *tool-calling*
* **Causa:** modelos locais reduzidos sob os 6 GiB de VRAM da RTX 2060 entregaram baixa confiabilidade na geração de consultas PromQL estruturadas
* **Mitigação Aplicada:** tráfego AIOps redirecionado para `vanguard-holmes` com **`gemini-3.8-flash`** no Free Tier (custo zero e maior precisão)

## Decisão Arquitetural (ADR)
* **Isolamento em `ai-net` e falha explícita no grafo:** manter o nó visível em estado `error` com RCA honesto demonstra governança de trade-offs reais (qualidade de *tool-calling* + limite de VRAM + FinOps) em vez de mascarar decisões de arquitetura.
* **Zero impacto no caminho crítico:** apenas o `vanguard-holmes` possui aresta não-crítica para o `ollama-inference`, garantindo que a indisponibilidade de IA nunca derrube o plano de dados (`vanguard-api`).

## Evidências & Código
* [topology/services.yaml](https://github.com/jdanilocorrea/astrolabe/blob/main/topology/services.yaml) — contrato do nó `ollama-inference`, `aiops_rca` e aresta `holmes-to-ollama-fallback` (`critical: false`)
* [frontend/src/utils/blastRadius.ts](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/src/utils/blastRadius.ts) — propagação diferenciada entre dependências críticas e degradadas
