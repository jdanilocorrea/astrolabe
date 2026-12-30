# vanguard-db

Instância **PostgreSQL 17 Alpine** executada em modo *rootless* via Podman Quadlet, isolada exclusivamente na rede interna `vanguard-net`.

## Detalhes Operacionais
* **Isolamento de Rede:** sem `PublishPort=` no host — acessível somente por serviços dentro da `vanguard-net`
* **Mapeamento Rootless:** `UserNS=host` para sobrescrever `keep-id` global e rodar o daemon sob UID não-root `postgres` (`70`)
* **Persistência:** volume gerenciado `vanguard-pgdata.volume`
* **Limite de Recursos:** `MemoryMax=512M`

## Decisão Arquitetural (ADR)
* **Zero exposição de porta no host:** elimina superfície de ataque na camada de dados; somente o serviço `vanguard-api` consome a porta `5432` na rede privada `vanguard-net`.
* **Dependência crítica única:** no simulador de *Blast Radius*, derrubar o `vanguard-db` propaga impacto crítico diretamente para `vanguard-api` e `astrolabe-ui`, evidenciando o ponto único de falha para planejamento de resiliência.

## Sondagem de Saúde
~~~zsh
podman exec vanguard-db pg_isready -U vanguard -d vanguard
~~~

## Evidências & Código
* [topology/services.yaml](https://github.com/jdanilocorrea/astrolabe/blob/main/topology/services.yaml) — aresta `api-to-db` (`critical: true`, PostgreSQL / TCP 5432)
* [frontend/src/utils/blastRadius.test.ts](https://github.com/jdanilocorrea/astrolabe/blob/main/frontend/src/utils/blastRadius.test.ts) — testes unitários Vitest de propagação crítica multi-hop
