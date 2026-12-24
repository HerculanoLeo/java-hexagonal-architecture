# Inventário funcional — gestão

Levantado a partir de `frontend/gestao` (versão preliminar). Cada item é critério de paridade da reescrita.
Legenda da coluna **Correção**: comportamento que muda intencionalmente na reescrita.

## Permissões (`ROLES`)

Client roles do client de audiência `starter` (`resource_access.starter.roles`).

| Enum | Role | Uso |
|------|------|-----|
| `ADMIN` | `admin` | Bypass de qualquer checagem; nunca atribuível a grupo |
| `USUARIOS` | `usuarios` | Usuários |
| `GRUPOS` | `grupos` | Grupos |
| `SEGURANCA_USUARIOS_ONLINE` | `seguranca-usuarios-ativos` | Usuários Online |
| `SEGURANCA_HISTORICO_LOGINS` | `seguranca-historico-login` | Histórico de logins |
| `CONFIGURACAO` | `configuracao` | Configurações |
| `NOTIFICACAO` | `notificacao` | Reservada (roadmap) |

## Rotas

| # | URL | Permissão | Spec | Correção |
|---|-----|-----------|------|----------|
| 1 | `/login?redirect` | não autenticado | [auth-paginas](paginas/auth-paginas.md) | Login OIDC próprio |
| 2 | `/register` | não autenticado | [auth-paginas](paginas/auth-paginas.md) | Guard aplicado |
| 3 | `/` | autenticado | [home](paginas/home.md) | — |
| 4 | `/me` | autenticado | [me](paginas/me.md) | — |
| 5 | `/me/dados` | autenticado | [me](paginas/me.md) | `nome` ≥ 2 (SentinelFlow) |
| 6 | `/me/senha` | autenticado | [me](paginas/me.md) | — |
| 7 | `/administracao/acesso/usuarios` | `USUARIOS` | [usuarios](paginas/usuarios.md) | Filtros na URL |
| 8 | `/administracao/acesso/usuarios/novo` | `USUARIOS` | [usuarios](paginas/usuarios.md) | — |
| 9 | `/administracao/acesso/usuarios/$usuarioId` | `USUARIOS` | [usuarios](paginas/usuarios.md) | Confirmação em ações |
| 10 | `/administracao/acesso/grupos` | `GRUPOS` | [grupos](paginas/grupos.md) | Filtros na URL |
| 11 | `/administracao/acesso/grupos/novo` | `GRUPOS` | [grupos](paginas/grupos.md) | ≥ 1 role |
| 12 | `/administracao/acesso/grupos/$grupoId` | `GRUPOS` | [grupos](paginas/grupos.md) | ≥ 1 role |
| 13 | `/administracao/configuracoes` | `CONFIGURACAO` | [configuracoes](paginas/configuracoes.md) | GET sem escrita |
| 14 | `/administracao/seguranca/historico-logins` | `SEGURANCA_HISTORICO_LOGINS` | [historico-logins](paginas/historico-logins.md) | Filtros na URL |
| 15 | `/administracao/seguranca/usuarios-online` | `SEGURANCA_USUARIOS_ONLINE` | [usuarios-online](paginas/usuarios-online.md) | Revogação imediata |
| 16 | `/unauthorized` | — | [comuns](paginas/comuns.md) | — |
| 17 | 404 (notFound) | — | [comuns](paginas/comuns.md) | `notFoundComponent` real |
| 18 | erro (errorComponent) | — | [comuns](paginas/comuns.md) | `errorComponent` real |
| 19 | `GET /health` | — | [comuns](paginas/comuns.md) | — |
| 20 | `/api/auth/login`, `/callback`, `/logout` | — | [auth](auth.md) | Substitui `/api/auth/$` (better-auth) |

Shell autenticado: [shell](paginas/shell.md).

## Endpoints do backend consumidos

| Método | Path (`/api/v1`) | Entity | Uso |
|--------|------------------|--------|-----|
| GET | `/auth/me` | viewer | Usuário autenticado; `tipo` alimenta `applicationType` da sessão (login/refresh) |
| PUT | `/auth/me` | viewer | Atualiza `nome` |
| GET | `/auth/grupo` | viewer | Grupo do usuário (404/204 → sem grupo) |
| PUT | `/auth/me/senha` | viewer | Troca senha |
| GET | `/sistema/usuario` | usuario | Lista (`nome`, `email`, `status`) |
| GET | `/sistema/usuario/{id}` | usuario | Detalhe |
| GET | `/sistema/usuario/{id}/grupo` | usuario | Grupo (404 → null) |
| POST | `/sistema/usuario` | usuario | Cadastro |
| PUT | `/sistema/usuario/{id}` | usuario | Atualização |
| PUT | `/sistema/usuario/{id}/ativar` | usuario | Ativar |
| DELETE | `/sistema/usuario/{id}/inativar` | usuario | Inativar |
| PUT | `/sistema/usuario/{id}/reset-password` | usuario | Redefinir senha |
| GET | `/sistema/grupo` | grupo | Lista (`nome`) |
| GET | `/sistema/grupo/{id}` | grupo | Detalhe |
| POST | `/sistema/grupo` | grupo | Cadastro |
| PUT | `/sistema/grupo/{id}` | grupo | Atualização |
| DELETE | `/sistema/grupo/{id}` | grupo | Exclusão |
| GET | `/sistema/roles` | role | Catálogo de roles |
| GET | `/seguranca/historico-logins` | historico-login | Auditoria |
| POST | `/seguranca/historico-logins` | historico-login | Registro no callback de login |
| DELETE | `/seguranca/sessoes/{identityId}` | session | Logout global no IdP |

## Dados próprios do BFF (Prisma, schema `gestao`)

| Modelo | Uso |
|--------|-----|
| `AuthSession` | Sessão OIDC (tokens criptografados, IP, UA, expiração, `applicationType` vindo de `GET /auth/me`). Fonte de Usuários Online |
| `Menu` | Árvore de navegação filtrada por role (fallback `DEFAULT_MENU_NODES`) |
| `PlatformSettings` | Branding white-label (cores em JSON validado por zod) |

## Correções transversais

1. Queda do backend (503) não desloga: 401 desloga; rota sem permissão → `/unauthorized` (guard); 403 do servidor → painel "Acesso negado"; 5xx → `errorComponent`.
2. Filtros/paginação/ordenação das listas na URL.
3. Menu com `Link` do router; submenu da rota ativa abre automaticamente.
4. Forms tipados, sem `as any`, padrão Zod + SentinelFlow ([formularios.md](formularios.md)).
5. Grupo exige ≥ 1 role.
6. Confirmação antes de Ativar, Inativar e Redefinir senha.
7. Variáveis de branding aplicadas em `<html>` (alcançam portais: dialogs, dropdowns, drawer).
8. Tema persistido só em cookie; resolução em um único módulo.
9. `errorComponent`/`notFoundComponent` reais.
10. `QueryClient` com `staleTime` padrão (30 s).
11. GET de settings não escreve no banco e exige autenticação; layout público usa só o subconjunto de branding.
12. Revogar sessão é imediato (sessão validada no banco a cada request, cache curto por processo).
13. Versões fixadas.

## Checklist de paridade

Verificado no código (typecheck, lint de fronteiras FSD, build, testes unitários e smoke E2E sem dependências):

- [x] 1–20 das rotas acima implementadas (route tree gerado) com guard de permissão.
- [x] Todos os endpoints do backend da tabela acima consumidos pelas entities.
- [x] Seeds de menu e settings equivalentes aos defaults atuais (`prisma/seed.ts`).
- [x] Forms com schema Zod espelhando o SentinelFlow e `mapServerErrors` nos campos.
- [x] Shell: hybrid/sidebar/drawer, tema, user menu, footer, breadcrumbs, título.

Pendente de validação manual com backend + Keycloak reais:

- [ ] Login/logout/refresh contra o realm, roles extraídas do token.
- [ ] Fluxos de cadastro/edição com erros SentinelFlow reais do backend.
- [ ] Revogação de sessões (individual e global no IdP).
