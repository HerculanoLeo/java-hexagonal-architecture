# Multi-tenant / Organização

## Classificação (planejada)

- **DDD:** Core (extensão)
- **Camada:** backend + frontend

## Objetivo

Suporte a múltiplos clientes/organizações com isolamento de dados, seletor de tenant na topbar e permissões por escopo.

## Evidências atuais

- Regras de UI em `frontend-architecture.mdc` mencionam multi-tenant
- **Sem** entity `tenant` ou `domain-tenant` no código
- Sem seletor de cliente implementado
- `TipoAcesso` + `relacionadoId` preparam extensão futura
- **Tenant decidido pelo backend:** o token não carrega tipo nem tenant (sem claim `application`). O
  `relacionadoId` vem da tabela local do tipo (`TipoAcessoResolverService`; hoje `identity.tb_client_api` para
  service accounts). Novos tipos (ex.: usuário de cliente) entram como nova tabela + novo resolver na composition root.

## Implementação sugerida

1. Backend: novo módulo `domain-tenant` ou extensão de `bc-plataforma` com `organizacaoId` em entidades.
2. Organização ativa: resolvida no backend (tabela de vínculo + resolver), opcionalmente selecionada por header —
   nunca confiada a claim do token.
3. Frontend: seletor na topbar, filtros por tenant em listagens, estados vazios por escopo.
4. Keycloak: apenas identidade + client roles do `starter`; vínculo com organização fica no banco.
5. Documentar subdomínios em `docs/domains/core/` após implementação.

## Referências

- [bff/platform-settings.md](../bff/platform-settings.md) — branding por tenant
- [core/iam/usuario-sistema.md](../core/iam/usuario-sistema.md) — usuários backoffice
- [IAM — orquestração cadastro](../orchestration/cadastro-usuario-sistema.md)
