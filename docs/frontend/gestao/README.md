# Frontend de gestão — Arquitetura alvo

App: [`frontend/gestao`](../../../frontend/gestao) (TanStack Start v1 estável + React 19 + FSD), reescrito a partir do
inventário de [`funcionalidades.md`](funcionalidades.md) (paridade + correções).

| Documento | Conteúdo |
|-----------|----------|
| [`funcionalidades.md`](funcionalidades.md) | Inventário funcional + checklist de paridade |
| [`auth.md`](auth.md) | OIDC server-side (openid-client + sessão Postgres) |
| [`formularios.md`](formularios.md) | Padrão Zod + SentinelFlow |
| [`nao-funcionais.md`](nao-funcionais.md) | Tema, branding, erros, a11y, testes, build |
| [`paginas/`](paginas/) | Spec por página (campos, regras, endpoints, aceite) |

## Stack

| Item | Escolha |
|------|---------|
| Framework | `@tanstack/react-start` (versões fixadas, sem `latest`) |
| Dados | TanStack Query (`queryOptions` + `ensureQueryData` no loader + `useSuspenseQuery`) |
| Forms | TanStack Form `createFormHook` + Zod (Standard Schema) |
| UI | Tailwind 4 + shadcn (radix) + lucide |
| Auth | OIDC Authorization Code + PKCE via `openid-client`, sessão opaca em cookie httpOnly |
| Persistência BFF | Prisma (Postgres, schema `gestao` definido em `DATABASE_URL?schema=gestao`): `AuthSession`, `Menu`, `PlatformSettings` |
| Testes | Vitest (unit) + Playwright (smoke E2E) |

## Camadas FSD

```
src/
  app/        router, start.ts (middlewares globais), providers, styles
  routes/     file-based routes — FINAS (validateSearch, beforeLoad, loader, component=Page)
  pages/      composição de tela (uma pasta por página)
  widgets/    blocos compostos: app-shell, content-layout, auth-layout
  features/   interações de usuário: forms, ações, filtros
  entities/   modelo de negócio: model (zod/tipos), api (server fns + queryOptions), ui
  shared/     infra transversal sem domínio: ui, form, api client, auth core, db, config, lib
```

Regra de import (ESLint `boundaries`, erro):

| Camada | Pode importar |
|--------|---------------|
| `app`, `routes` | todas |
| `pages` | widgets, features, entities, shared |
| `widgets` | features, entities, shared |
| `features` | entities, shared (**feature não importa outra feature** — a page compõe via props/slots) |
| `entities` | shared (e outras entities **só via public API**) |
| `shared` | shared |

- Cada slice expõe `index.ts` (public API). Imports externos ao slice só via `index.ts` (exceção: `@/<camada>/<slice>/server`).
- Dentro do slice, imports relativos.
- Código server-only fica em arquivos `*.server.ts` e só é usado dentro de handlers de `createServerFn`/server routes (o compilador do Start remove esses imports do bundle cliente; o build é verificado). Nada de `await import()` defensivo.
- `shared` não conhece entidades de negócio. Exceção deliberada: `shared/auth/roles.ts` (`SISTEMAS`), porque middlewares e guards de `shared/auth` dependem das roles.
- Componentes genéricos de listagem (`DataTable`, `FilterBar`, `ConfirmDialog`) ficam em `shared/ui`.

## Padrões TanStack

- **Rota:** `validateSearch` (zod) → `loaderDeps` → `loader` com `context.queryClient.ensureQueryData(xQueryOptions(...))` → `component` vindo de `pages`.
- **Query:** cada entity exporta factories `xQueryOptions()` e `xKeys`. Mutations invalidam pelas keys.
- **Server fn:** `createServerFn({ method }).middleware([authMiddleware]).validator(schema).handler(...)`, em arquivos `*.functions.ts`; helpers server-only em `*.server.ts`.
- **Skills oficiais:** o bloco `intent-skills` em [`frontend/gestao/AGENTS.md`](../../../frontend/gestao/AGENTS.md) mapeia as skills de agente publicadas pelos pacotes TanStack (`pnpm exec intent load <skill>`). Regras extraídas delas: sem `verbatimModuleSyntax`, env lido por request, auth em toda server fn privada, CSRF global (`createCsrfMiddleware`).
- **Auth:** `authMiddleware` injeta `context.viewer` e `context.accessToken`; `roleMiddleware(...roles)` encadeia (403). Guard de UI: `_auth/route.tsx` carrega o viewer **uma vez** (`beforeLoad`) e rotas filhas usam `beforeLoad: requireRoles(...)` sobre o `context`, sem RPC extra.
- **Erros:** `ApiHttpError` atravessa a fronteira server fn com serialization adapter (status + payload preservados).
- **Listas:** filtros/paginação/ordenação na URL (`validateSearch`), nunca em `useState`.
