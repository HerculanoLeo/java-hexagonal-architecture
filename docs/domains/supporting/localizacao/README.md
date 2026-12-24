# Localização

## Classificação

- **DDD:** Supporting
- **Camada:** backend

## Responsabilidade

Dados geográficos brasileiros: CEP (consulta APIs externas), estados e municípios (cadastro referência).

## Subdomínios

- [cep.md](cep.md) — consulta CEP com cache
- [estado.md](estado.md) — UF
- [municipio.md](municipio.md) — municípios por estado

## Módulo

`backend/bc-localizacao`

Schema PostgreSQL: `localizacao` — Liquibase em `bc-localizacao/src/main/resources/db/changelog/localizacao/`.

## Dependências

- `shared-kernel` apenas (Modulith)
- APIs externas: Brasil API / ViaCEP (Feign)

## Implementação futura

- Uso em formulários de endereço no frontend admin
- Integração com multi-tenant (endereços por organização)
