# astrolabe-ui

Frontend interativo **2D/3D WebGL** do portfólio **ASTROLABE // DEVSECOPS & AIOPS**, exibindo a topologia de serviços em blocos 3D com bordas neon pulsantes por status.

## Funcionalidades Ativas
* **Cena Unificada 3D / 2D:** alternância suave entre visão isométrica orbital e grafo superior estilo Obsidian sobre malha quadriculada
* **Documentação Viva (`docs/*.md`):** Drawer Cyberpunk inline com decodificação UTF-8 estrita, sanitização XSS (`rehype-sanitize`) e botão de cópia nos blocos de código
* **Operação & AIOps:** filtros combinados por Status/Namespace/Cloud, busca rápida (`Ctrl+K` com *camera fly-to*), *Deep-Linking* por URL e simulador de *Blast Radius*
* **Empacotamento:** container *rootless* `nginx-unprivileged` em modo `ReadOnly=true` (`127.0.0.1:3080`) e publicação estática no GitHub Pages
