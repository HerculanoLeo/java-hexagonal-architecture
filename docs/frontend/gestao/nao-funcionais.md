# Requisitos não funcionais

## Tema

- Opções: Claro, Escuro, Sistema (padrão).
- Persistência: **apenas** cookie `gestao_theme` (1 ano, não httpOnly). SSR aplica `class="dark"` quando preferência = dark; para `system`, script inline mínimo no `<head>` resolve `prefers-color-scheme` antes da pintura.
- Um único módulo (`shared/lib/theme`) resolve e aplica o tema; Toaster e componentes leem o mesmo store.

## Branding (white-label)

- Fonte: `PlatformSettings` (Prisma) → `getBranding` (server fn pública, só leitura, cache por processo invalidado no save).
- CSS variables aplicadas no `<html style>` (SSR) — alcança portais. Light/dark: as variáveis são geradas para os dois temas (`--x` e override em `.dark`) via `<style>` inline, sem recomputar no cliente.
- Logo: `/logo192.png` (static) ou URL externa.

## Erros e estados

- `errorComponent` raiz e por layout; `notFoundComponent` raiz.
- Estados explícitos: loading (pending component), vazio, erro, sem permissão.
- Toasts (sonner) via `shared/ui/toast` com aliases `sucesso`, `atencao`, `falha`, `informacao`.

## Acessibilidade

- `aria-current="page"` em menu ativo, `aria-sort` em colunas ordenáveis, `aria-invalid`/`aria-describedby` nos campos.
- Dialogs de confirmação com foco gerenciado (radix).

## Dados

- `QueryClient`: `staleTime` 30 s, `retry` 1 para queries, 0 para mutations.
- SSR com `@tanstack/react-router-ssr-query`.

## Testes

- Vitest: schemas (paridade Zod × SentinelFlow), `lib`, `mapServerErrors`, auth core (crypto, roles, redirect seguro), componentes de `shared/ui` (DataTable). Playwright: smoke sem dependências externas (`e2e/`).
- Playwright: smoke (health, página de login renderiza, redirect para login sem sessão).

## Build e deploy

- Node 26+, pnpm. Versões fixadas no `package.json`.
- Docker runtime-only: `docker-entrypoint.sh` sobe o OpenBao Agent quando `/openbao/agent.hcl` existe (modo `env` + `exec`) ou chama `start.sh` diretamente.
- `start.sh`: `prisma migrate deploy` (via `DATABASE_MIGRATION_URL` ou fallback `DATABASE_URL`) → `node prisma/grant-app-role.mjs` (concede DML ao usuário de aplicação no schema `gestao`) → `node .output/server/index.mjs` (runtime com `DATABASE_URL`).
- `GET /health` → `{ "status": "UP" }`.
