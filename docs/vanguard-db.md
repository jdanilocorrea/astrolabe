# vanguard-db

Instância **PostgreSQL 17 Alpine** executada em modo *rootless* via Podman Quadlet, isolada exclusivamente na rede interna `vanguard-net`.

## Detalhes Operacionais
* **Isolamento de Rede:** sem `PublishPort=` no host — acessível somente por serviços dentro da `vanguard-net`
* **Mapeamento Rootless:** `UserNS=host` para sobrescrever `keep-id` global e rodar o daemon sob UID não-root `postgres` (`70`)
* **Persistência:** volume gerenciado `vanguard-pgdata.volume`
* **Limite de Recursos:** `MemoryMax=512M`

## Sondagem de Saúde
~~~zsh
podman exec vanguard-db pg_isready -U vanguard -d vanguard
~~~
