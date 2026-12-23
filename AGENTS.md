# java-hexagonal-architecture — Guia para Agentes

Starter público de **painel administrativo SaaS** multi-usuário: backend Java (**Spring Boot 4.2** + Modulith 2.2) + frontend TanStack Start (BFF) + Keycloak.

> Repositório **anonimizado** (sem credenciais reais).

## Comece aqui

| Recurso | Descrição |
|---------|-----------|
| [**Catálogo de domínios**](docs/domains/README.md) | **Referência principal** — subdomínios, paths no código, regras, roadmap |
| [**OpenBao / secrets**](docs/openbao/README.md) | Integração OpenBao Agent + live reload |
| [Backend AGENTS.md](spring-boot/backend/AGENTS.md) | API Java, Modulith, endpoints |
| [Frontend AGENTS.md](frontend/gestao/AGENTS.md) | TanStack Start v1, FSD, convenções, skills TanStack |
| [Specs do frontend](docs/frontend/gestao/README.md) | Funcionalidades, auth OIDC, formulários, specs por página |
| [Frontend rules](frontend/gestao/.cursor/rules/) | FSD, UI, entity slices |

## Estrutura do repositório

```
spring-boot/
  backend/           # Maven multi-module (Spring Boot + Modulith)
  dependencias/      # Keycloak + OpenTelemetry + Grafana + Postman collections
  docker-compose.yaml
frontend/gestao/     # TanStack Start v1 + Prisma (BFF, FSD, OIDC server-side)
docs/domains/        # Documentação / specs por domínio
docs/frontend/gestao/ # Specs funcionais do frontend de gestão
docs/openbao/        # Secret manager (OpenBao)
```

## Cursor rules

### Backend (`spring-boot/backend/.cursor/rules/`)

| Rule | Foco |
|------|------|
| `backend-architecture.mdc` | Hexagonal, Modulith, convenções |
| `backend-domains.mdc` | DDD, bounded contexts |
| `backend-testing.mdc` | JUnit, JaCoCo |
| `backend-logging.mdc` | INFO mascarado / DEBUG aberto, etapas |
| `postman-collection.mdc` | Endpoint → Postman (`dependencias/collections/`) |

### Frontend (`frontend/gestao/.cursor/rules/`)

| Rule | Foco |
|------|------|
| `frontend-architecture.mdc` | FSD, server fns, rotas, AppShell |
| `frontend-domains.mdc` | Entity slices, BFF vs Java |
| `frontend-testing.mdc` | Vitest unitário, Playwright smoke |
| `frontend-logging.mdc` | Pino JSON (OTel), push OTLP (`OTEL_ENABLED`), INFO mascarado / DEBUG aberto, `uid`/`X-Request-Id` |

## Fluxo de dados

```
Browser ⇄ TanStack Start (BFF, cookie de sessão httpOnly)
            → Prisma (sessões OIDC, menu, settings)
            → Backend Java /api/v1 com o access token da sessão (IAM, localização, notificação, segurança)
            → Provider OIDC (Keycloak) — Authorization Code + PKCE, server-side
```

## Comandos úteis

```bash
cd spring-boot/backend && mvn test
cd frontend/gestao && pnpm lint && pnpm typecheck && pnpm test
cd frontend/gestao && pnpm dev
cd frontend/gestao && pnpm build && pnpm test:e2e
```

## Novo subdomínio

1. Documentar em [`docs/domains/`](docs/domains/README.md) (copiar `_template.subdomain.md`).
2. Implementar backend e/ou frontend conforme classificação.
3. Atualizar rules `*-domains.mdc` se necessário.
