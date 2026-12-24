# Java Hexagonal Architecture — Modular Monolith

Demonstração pública de **monolito modular** com **DDD** e **Arquitetura Hexagonal** (Ports & Adapters): backend Spring Boot + frontend TanStack Start (BFF).

> Este repositório **anonimizado** — sem credenciais reais e sem referências a empresas/clientes, espelha a arquitetura de um projeto real que gerencio como Arquiteto de Software.

## Estrutura

```
spring-boot/
  backend/           # Maven multi-module (API Java)
  dependencias/      # Keycloak realm, OpenTelemetry, Grafana, Postman, pipelines CI/CD
  docker-compose.yaml
frontend/gestao/     # TanStack Start + Prisma (BFF / painel admin)
docs/domains/        # Catálogo de domínios / specs
docs/frontend/       # Specs funcionais do frontend de gestão
docs/openbao/        # Integração OpenBao (runtime config + live reload)
AGENTS.md            # Guia para agentes de IA
```

## Backend — módulos Maven

| Módulo | Papel |
|--------|-------|
| `shared-kernel` | Enums, exceções, eventos base e utilitários cross-cutting |
| `bc-identity` | Keycloak / identidade (usuários, grupos, roles) |
| `bc-authorize` | Usuário autenticado, self-service e RBAC de sessão |
| `bc-plataforma` | Usuários, grupos e roles da plataforma (`/sistema/*`) |
| `bc-notificacao-events` | Contratos de eventos cross-module de notificação |
| `bc-notificacao` | E-mail transacional (Freemarker) + listeners e processamento |
| `bc-localizacao` | CEP, UF e município |
| `bc-seguranca` | Histórico de login e invalidação de sessão Keycloak |
| `api-cadastros` | Composition root (`/api/v1`) |

## Stack

**Backend:** Java 25, Spring Boot 4.2.1, Spring Modulith 2.2.0, Spring Cloud 2026.0.1, Keycloak, Liquibase, PostgreSQL 18+ (`uuidv7()`), OpenTelemetry, OpenBao (runtime config + live reload)

**Frontend:** Node >= 26, React 19, TanStack Start v1 (Router/Query/Form), FSD, Prisma 7, OIDC server-side (`openid-client`), Tailwind v4, shadcn/ui, Pino + OpenTelemetry (OTLP), Vitest, Playwright

## Desenvolvimento

```bash
# Backend
cp spring-boot/.env.example spring-boot/.env
cd spring-boot/backend && mvn test
cd spring-boot/backend && mvn -pl api-cadastros -am spring-boot:run

# Frontend (BFF)
cp frontend/gestao/.env.example frontend/gestao/.env.local
cd frontend/gestao && pnpm install && pnpm db:deploy && pnpm db:seed && pnpm dev
cd frontend/gestao && pnpm lint && pnpm typecheck && pnpm test
```

Variáveis: `spring-boot/.env.example` e `frontend/gestao/.env.example` (valores dummy).

## Documentação

- [Catálogo de domínios](docs/domains/README.md)
- [Specs do frontend de gestão](docs/frontend/gestao/README.md)
- [OpenBao — runtime config e secrets](docs/openbao/README.md)
- [Observabilidade / Grafana dashboards](spring-boot/dependencias/grafana/README.md)
- [Keycloak — realm de desenvolvimento](spring-boot/dependencias/keycloak/README.md)
- [Collection Postman](spring-boot/dependencias/collections/)
- [AGENTS.md](AGENTS.md)
- [Backend AGENTS.md](spring-boot/backend/AGENTS.md)
- [Frontend AGENTS.md](frontend/gestao/AGENTS.md)

## CI/CD

Existe uma pipeline de CI/CD construída sobre este projeto (trigger, build e deploy). Os scripts de referência anonimizados com placeholders estão documentados em [`spring-boot/dependencias/jenkins/README.md`](spring-boot/dependencias/jenkins/README.md).

## Status

- **Spring Boot**: implementação principal (avançada)
- **Frontend (TanStack Start)**: painel admin + BFF incluído
- **Quarkus**: planejado (`quarkus/` ainda não incluído)

