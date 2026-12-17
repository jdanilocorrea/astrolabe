# ollama-inference

Serviço local de inferência **Ollama** na rede isolada `ai-net`, atualmente **offline (`error`)** por decisão arquitetural.

## Análise de Causa Raiz (RCA)
* **Sintoma:** serviço parado e indisponível para chamadas de *tool-calling*
* **Causa:** modelos locais reduzidos sob os 6 GiB de VRAM da RTX 2060 entregaram baixa confiabilidade na geração de consultas PromQL estruturadas
* **Mitigação Aplicada:** tráfego AIOps redirecionado para `vanguard-holmes` com **`gemini-3.8-flash`** no Free Tier (custo zero e maior precisão)
