# Usuario Autenticado

## Classificação

- **DDD:** Core
- **Camada:** backend + frontend (proxy)

## Responsabilidade

Self-service do usuário logado: consultar/atualizar perfil, grupo associado e trocar senha.

## Regras de negócio

- Endpoints exigem JWT válido (OAuth2 Resource Server).
- **Permissões** = somente `resource_access.<resource-client-id>.roles` (padrão `starter`, configurável em
  `api.oauth.keycloak.resource-client-id`). Realm roles e roles homônimas de outros clients são ignoradas.
- **Tipo de acesso e tenant são decididos no backend**, nunca por claim do token: `UsuarioAutenticadoProviderAdapter`
  (composition root `api-cadastros`) consulta todas as estratégias `TipoAcessoResolverService` pelo `sub`:
  - `UsuarioSistemaTipoAcessoResolverAdapter` → `plataforma.tb_sistema_usuario` (`USUARIO_SISTEMA`);
  - `ClienteSistemaTipoAcessoResolverAdapter` → `identity.tb_client_api` por usuário de service account (tipo e
    `relacionadoId` gravados no cadastro do client).
  - 0 correspondências → `ANONYMOUS` (log `warn`); mais de 1 → erro explícito (`IllegalStateException`, log `error`).
  - Jobs internos (`OAuthUser.sistemaInterno`) → `CLIENTE_SISTEMA` sem consulta.
- Cache `authenticated-user-cache` por `sub`; `ANONYMOUS` não é cacheado. Invalidação por evento
  (`ClientApiAcessoAlteradoEvent`, `UsuarioAtivadoEvent`, `UsuarioInativadoEvent`) e em `PUT /auth/me`.
- `/auth/me` retorna dados do usuário autenticado, incluindo `tipo` (consumido pelo BFF como `applicationType`).
- `/auth/me` (PUT) atualiza o nome (Keycloak + persistência local) para `USUARIO_SISTEMA`.
- `/auth/grupo` retorna o grupo de permissão; se o usuário não tiver grupo e for **usuário principal** (`main=true` no
  banco), retorna grupo sintético `"Usuário principal"` com as roles do JWT. Sem grupo e sem main → `204 No Content`.
- Troca de senha valida senha atual e política Passay; publica `NotificacaoTrocaSenhaEvent`.
- No frontend, `hasRole` trata `admin` como bypass de qualquer role exigida (super user).

## Estrutura de código

### Backend

```
backend/domain-authorize/src/main/java/com/lodh8/starter/authorize/
  api/controller/UsuarioAutenticadoController.java
  app/impl/UsuarioAutenticadoServiceImpl.java
  infra/authentication/
```

### Frontend

```
frontend/gestao/src/entities/viewer/
  api/viewer.functions.ts   # getViewerProfile, updateMeusDados, trocarSenha
  model/viewer.ts
frontend/gestao/src/features/meus-dados/
frontend/gestao/src/features/trocar-senha/
frontend/gestao/src/pages/me/
frontend/gestao/src/routes/_auth/me/
```

## Onde encontrar

| Artefato   | Path                                                     |
|------------|----------------------------------------------------------|
| Controller | `domain-authorize/.../UsuarioAutenticadoController.java` |
| BFF        | `frontend/gestao/src/entities/viewer/api/viewer.functions.ts`   |
| Auth infra | `frontend/gestao/src/shared/auth/`                              |
| Tests      | `domain-authorize/src/test/.../`                         |

## Contratos

### REST (`/api/v1/auth`)

| Método | Path             | Descrição            |
|--------|------------------|----------------------|
| GET    | `/auth/me`       | Perfil autenticado   |
| GET    | `/auth/grupo`    | Grupo do usuário     |
| PUT    | `/auth/me`       | Atualizar meus dados |
| PUT    | `/auth/me/senha` | Trocar senha         |

### Eventos

- **Publica:** (indireto) `NotificacaoTrocaSenhaEvent` via notification

### Frontend (Zod)

- `meusDadosUpdateSchema`, `trocarSenhaRequestSchema`
- `UsuarioAutenticadoDto`, `MeusDadosProfileDto`

## Dependências

- `domain-identity` (usuarios, grupos)
- `shared-kernel`, OAuth2 JWT
- Rotas: `/me/dados`, `/me/senha`

## Testes

- Controller/service tests em `bc-authorize/src/test/` (`AuthenticationManagerDecoratorTest`: só client roles do
  resource client)
- Resolver/cache em `api-cadastros/src/test/.../infra/authorize/` (0/1/2 vínculos, ANONYMOUS sem cache, evict)
- Frontend: `meus-dados-*-schema.test.ts`

## Implementação futura

- Avatar/foto de perfil
- Preferências de usuário além de senha
