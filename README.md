# ASTROLABE // DevSecOps & AIOps Topology Matrix

Visualizador interativo **2D/3D em WebGL** para topologias de infraestrutura DevSecOps e AIOps, com estética *Cyberpunk Neon*, painel de documentação Markdown por serviço, simulador de *Blast Radius* e suporte a **Live Ops** sobre containers Podman *rootless* (Quadlets).

* **Página do Projeto (GitHub Pages — snapshot estático sanitizado):** [https://jdanilocorrea.github.io/astrolabe/](https://jdanilocorrea.github.io/astrolabe/)
* **Repositório:** [https://github.com/jdanilocorrea/astrolabe](https://github.com/jdanilocorrea/astrolabe) (`git@github.com:jdanilocorrea/astrolabe.git`)
* **Imagens OCI Assinadas (GHCR):** `ghcr.io/jdanilocorrea/astrolabe-api:latest` e `ghcr.io/jdanilocorrea/astrolabe-ui:latest`

---

## Arquitetura Dual-Mode

| Modo | Fonte de Dados | Onde Executa | Segurança |
| :--- | :--- | :--- | :--- |
| **Public Showcase (`static`)** | `data/topology.json` + `docs/*.md` | GitHub Pages | `probe_url` removido no export; sem exposição de endpoints internos |
| **Live Control Plane (`live`)** | FastAPI + sondas HTTP + PromQL (`vanguard-vm`) | Rede `vanguard-net` via Quadlets (`127.0.0.1:3080`) | Containers *rootless*, `ReadOnly=true`, `DropCapability=ALL`, CSP estrita |

## Funcionalidades Principais

* **Grafo 2D/3D (Three.js / R3F / Drei):** nós por zona de *namespace* (`vanguard-net`, `ai-net`, `edge-sync`, `astrolabe-edge`), destaque de vizinhança, etiquetas de protocolo e bordas animadas por estado (`healthy`, `building`, `error`).
* **Inspeção & Documentação Local:** *tooltips* com *host*, *namespace*, métricas (`rps`, `p95`) e painel lateral com renderização Markdown UTF-8 sanitizada (`rehype-sanitize`) ligada diretamente à pasta `docs/`.
* **Pesquisa Rápida & Diagnóstico:** barra de pesquisa `Ctrl+K` com *fly-to*, filtros combinados, *deep-linking* por URL e simulador de **Blast Radius** com análise AIOps em modo *read-only*.

## Cadeia de Suprimentos & Hardening (100% Open Source)

* **Python 3.14 (`uv`, `ruff`, `ty`, `pytest`):** validação de contrato com Pydantic v2 + JSON Schema e remoção de empacotadores (`pip`, `setuptools`, `wheel`) no *runtime* OCI.
* **Frontend (React 19, TypeScript, Tailwind v4, Biome, Vite):** servido em Alpine 3.24 oficial com `nginx` não-root (`UID 10001`), cabeçalhos de segurança (`CSP`, `X-Frame-Options: DENY`, `nosniff`) e bloqueio de CVEs `CRITICAL/HIGH` corrigíveis no gate do CI.
* **CI/CD Blindado (GitHub Actions):** `permissions: {}` na raiz com menor privilégio por *job*, pinagem das Actions por SHA de 40 caracteres, auditoria `zizmor --pedantic`, `Gitleaks`, `Trivy`, geração de **SBOM SPDX (`Syft`)** e assinatura *keyless* via **Sigstore Cosign OIDC**.
* **Entrega Contínua (Podman Quadlets):** `AutoUpdate=registry` com `podman-auto-update.timer` e *healthchecks* nativos.

---

## Execução Local e Validação

### Pré-requisitos

* `uv`, `pnpm`, `just` e `podman` (*rootless*).

### Comandos Principais (`just`)

```zsh
# Validação completa (Python + Contrato + Frontend + SHA Pinning + zizmor)
just gate

# Listar todas as receitas disponíveis
just --list
```

### Operação via Quadlets (Fedora 45 — `vanguard-net`)

```zsh
podman network exists vanguard-net || podman network create vanguard-net
mkdir -p ~/.config/containers/systemd
cp deploy/quadlets/astrolabe-api.container ~/.config/containers/systemd/
cp deploy/quadlets/astrolabe-ui.container ~/.config/containers/systemd/

systemctl --user daemon-reload
systemctl --user enable --now astrolabe-api.service astrolabe-ui.service podman-auto-update.timer
```

A interface fica acessível em `[http://127.0.0.1:3080](http://127.0.0.1:3080)` e o *control plane* em `[http://127.0.0.1:8081/healthz](http://127.0.0.1:8081/healthz)`.

### Edge Ingress Separado (`vanguard-ingress` vs. `astrolabe-ui`)

Para hospedar múltiplos projetos no mesmo host sem acoplar o roteamento externo ao servidor da aplicação, o repositório separa duas camadas Nginx *rootless* na rede `vanguard-net`:

| Camada | Container | Responsabilidade |
| :--- | :--- | :--- |
| **Aplicação (UI interna)** | `astrolabe-ui` (`deploy/quadlets/astrolabe-ui.container`) | Serve os arquivos estáticos da SPA, aplica cabeçalhos de segurança (`CSP`, `X-Frame-Options: DENY`, `nosniff`) e faz proxy de `/api/` para `astrolabe-api:8081`. |
| **Edge Gateway (Ingress)** | `vanguard-ingress` (`deploy/ingress/vanguard-ingress.container`) | Gateway L7 declarativo/GitOps na rede `vanguard-net` (`127.0.0.1:8080:8080`), responsável por rotear *virtual hosts* (`deploy/ingress/conf.d/*.conf`) para `astrolabe-ui:8080` e outros projetos isolados, preservando integralmente os cabeçalhos de segurança da aplicação. |

```zsh
# Validar build OCI rootless + `nginx -t` em modo ReadOnly do vanguard-ingress
just ingress-build

# Instalar e iniciar o Quadlet do Edge Gateway (porta dedicada 127.0.0.1:8080)
just ingress-up
```

Para adicionar outro projeto na mesma rede `vanguard-net`, copie `deploy/ingress/conf.d/other-project.conf.example` para `deploy/ingress/conf.d/<projeto>.conf` e execute `just ingress-build`.

### Operação no macOS Apple Silicon (via `podman machine`)

Copie `deploy/quadlets/astrolabe-*.container` para `~/.config/containers/systemd/` dentro da VM `podman machine` (limite recomendado de 2 a 3 GiB RAM em máquinas com 8 GiB RAM), recarregue o `systemd --user` via `podman machine ssh` e execute periodicamente `podman system prune -f` para economizar disco.

### Verificação Criptográfica das Imagens (Sigstore Cosign)

```zsh
cosign verify \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  --certificate-identity-regexp "^https://github\.com/jdanilocorrea/astrolabe/\.github/workflows/ci-secops\.yml@refs/heads/main$" \
  ghcr.io/jdanilocorrea/astrolabe-api:latest
```
