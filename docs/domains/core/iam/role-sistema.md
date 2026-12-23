# Role Sistema

## Classificação

- **DDD:** Core
- **Camada:** backend + frontend (proxy, read-only)

## Responsabilidade

Catálogo read-only de permissões (roles) disponíveis para composição de grupos e guards de UI.

## Regras de negócio

- Listagem = **client roles** do resource client (`api.oauth.keycloak.resource-client-id`, padrão `starter`), com
  atributo `application.type` para filtrar por tipo de acesso. Realm roles não fazem parte do catálogo.
- Sem CRUD administrativo no starter atual — roles gerenciadas no IdP ou configuração de realm.
- Nomes de roles alinhados ao enum `ROLES` no frontend (`admin`, `usuarios`, `grupos`, `seguranca-usuarios-ativos`,
  `seguranca-historico-login`, `configuracao`, `notificacao`).

## Estrutura de código

### Backend

```
backend/domain-backoffice/src/main/java/com/lodh8/starter/backoffice/roles/
  api/controller/RoleSistemaController.java
  app/impl/RoleSistemaServiceImpl.java
  infra/RoleSistemaMapperAdapter.java
```

### Frontend

```
frontend/gestao/src/entities/role/
  api/role.functions.ts   # listRoles (GET /sistema/roles)
  api/role.queries.ts
  model/role.ts           # roleSchema, filterAssignableRoles, roleLabel
```

## Onde encontrar

| Artefato      | Path                                                            |
|---------------|-----------------------------------------------------------------|
| Controller    | `domain-backoffice/.../RoleSistemaController.java`              |
| BFF           | `frontend/gestao/src/entities/role/api/role.functions.ts`       |
| Permissões UI | `frontend/gestao/src/shared/auth/roles.ts`                      |
| Tests         | `domain-backoffice/src/test/.../RoleSistemaControllerTest.java` |

## Contratos

### REST (`/api/v1/sistema/roles`)

| Método | Path             | Descrição    |
|--------|------------------|--------------|
| GET    | `/sistema/roles` | Listar todas |

### Frontend

- `RoleDto`: `{ id, nome, descricao, tipo? }`

## Dependências

- `domain-identity` (roles provider)
- Consumido por: grupo-sistema, menu (filtragem), auth guards

## Testes

- `RoleSistemaControllerTest`

## Implementação futura

- UI admin para roles se sair do Keycloak-only
- Roles dinâmicas por tenant
