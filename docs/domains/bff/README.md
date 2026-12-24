# Domínios BFF

Domínios implementados exclusivamente no **TanStack Start** (`frontend/gestao`) com persistência **Prisma**
(schema PostgreSQL `gestao`, definido em `DATABASE_URL?schema=gestao`) ou auth OIDC server-side. Não possuem módulo Java
equivalente.

Especificação funcional completa do frontend: [docs/frontend/gestao](../../frontend/gestao/README.md).

## Proxy vs Prisma

| Tipo                 | Entity slices                                              | Integração                                   |
|----------------------|------------------------------------------------------------|----------------------------------------------|
| **Proxy**            | `usuario`, `grupo`, `role`, `viewer`, `historico-login`    | `backend(accessToken)` → backend Java        |
| **Prisma**           | `menu`, `platform-settings`, `session`                     | PostgreSQL schema `gestao`                   |
| **Auth transversal** | `shared/auth/`                                             | OIDC (`openid-client`) + `AuthSession` Prisma |

## Subdomínios

- [auth.md](auth.md) — OIDC, sessão, middlewares, permissões
- [menu.md](menu.md) — navegação AppShell
- [platform-settings.md](platform-settings.md) — branding e layout
- [session.md](session.md) — usuários online / revogação de sessão

## Schema Prisma

`frontend/gestao/prisma/schema.prisma` — modelos `AuthSession`, `PlatformSettings`, `Menu`.

## Implementação futura

Decisão atual: menu e branding **permanecem no BFF**. Reavaliar apenas com decisão explícita de mover para backend.
