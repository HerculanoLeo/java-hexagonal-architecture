# Auth (BFF)

## Classificação

- **DDD:** Generic (cross-cutting) + Core (permissões)
- **Camada:** BFF

## Responsabilidade

Login OIDC server-side (Authorization Code + PKCE, `openid-client`), sessão própria em Prisma, middlewares de
autorização e mapeamento de roles do token para permissões de UI (`ROLES`). Detalhes: [docs/frontend/gestao/auth.md](../../frontend/gestao/auth.md).

## Regras de negócio

- O browser só recebe um cookie `httpOnly` opaco; tokens ficam no banco, criptografados (AES-256-GCM).
- Toda server fn privada usa `authMiddleware` (401 sem sessão; 401 do backend encerra a sessão) e, quando aplicável,
  `roleMiddleware(...)` (403). `beforeLoad` com `requireRoles` é só UX.
- Roles = **client roles** do client de audiência `starter`, extraídas de `OIDC_ROLES_CLAIMS` (padrão
  `resource_access.starter.roles`). Realm roles e roles de outros clients **não** concedem permissão.
- **Tipo de acesso** (`applicationType`) não vem do token: o BFF consulta `GET /auth/me` (campo `tipo`) no login e a
  cada refresh e persiste em `AuthSession.applicationType`. Falha na consulta → `null` (sem acesso a rotas que exigem
  tipo); não derruba a sessão.
- **`admin` (`ROLES.ADMIN`)**: super user da plataforma (usuário principal). `hasRole` / `isPlatformAdmin`
  concedem qualquer permissão de UI/menu/rota. A role **não** é atribuível via grupo (`filterAssignableRoles`).
- Endpoints: `/api/auth/login`, `/api/auth/callback`, `POST /api/auth/logout` (RP-initiated logout no IdP).

## Onde encontrar

| Artefato           | Path                                                     |
|--------------------|----------------------------------------------------------|
| Fluxo OIDC         | `frontend/gestao/src/shared/auth/oidc-flow.server.ts`    |
| Sessão             | `frontend/gestao/src/shared/auth/session.server.ts`      |
| Middlewares        | `frontend/gestao/src/shared/auth/auth-middleware.ts`     |
| Guard de rota (UX) | `frontend/gestao/src/shared/auth/guards.ts`              |
| Permissões         | `frontend/gestao/src/shared/auth/roles.ts`               |
| Rotas HTTP         | `frontend/gestao/src/routes/api/auth/`                   |
| Login page         | `frontend/gestao/src/pages/auth/`                        |

## Dependências

- Provider OIDC (Keycloak por padrão), Prisma (`AuthSession`)
- Consumido por todos os domínios autenticados

## Testes

- `shared/auth/*.test.ts` (claims, crypto, redirect, roles, sessão: cache LRU + `applicationType` via `/auth/me`)
- `e2e/smoke.spec.ts` (redirect para login, logout só via POST)

## Implementação futura

- Multi-tenant: contexto de organização ativa na sessão (decidido pelo backend, não por claim do token)
