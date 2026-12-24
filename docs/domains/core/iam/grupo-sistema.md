# Grupo Sistema

## Classificação

- **DDD:** Core
- **Camada:** backend + frontend (proxy)

## Responsabilidade

Grupos de permissão que agregam roles do catálogo. Usuários são associados a um grupo para definir RBAC.

## Regras de negócio

- Nome único por grupo.
- Cada grupo possui um conjunto de roles (pode ser vazio); strings alinhadas ao Keycloak.
- CRUD completo; exclusão bloqueada quando o grupo possui usuários vinculados (`ConflictException`).
- Sincronização de grupo com Keycloak via `bc-identity`.

## Estrutura de código

### Backend

```
backend/bc-plataforma/src/main/java/com/lodh8/starter/plataforma/grupos/
  api/controller/GrupoSistemaController.java
  app/impl/GrupoSistemaServiceImpl.java
  domain/GrupoSistema.java
  infra/persistence/
```

### Frontend

```
frontend/gestao/src/entities/grupo/
frontend/gestao/src/features/grupo-editor/
frontend/gestao/src/features/grupo-delete/
frontend/gestao/src/pages/grupos/
frontend/gestao/src/routes/_auth/administracao/acesso/grupos/
```

## Onde encontrar

| Artefato   | Path                                                             |
|------------|------------------------------------------------------------------|
| Controller | `bc-plataforma/.../GrupoSistemaController.java`              |
| Service    | `bc-plataforma/.../GrupoSistemaServiceImpl.java`             |
| BFF        | `frontend/gestao/src/entities/grupo/api/grupo.functions.ts`      |
| Tests      | `bc-plataforma/src/test/.../GrupoSistemaControllerTest.java` |

## Contratos

### REST (`/api/v1/sistema/grupo`)

| Método | Path                  | Descrição |
|--------|-----------------------|-----------|
| GET    | `/sistema/grupo`      | Listar    |
| GET    | `/sistema/grupo/{id}` | Por ID    |
| POST   | `/sistema/grupo`      | Criar     |
| PUT    | `/sistema/grupo/{id}` | Atualizar |
| DELETE | `/sistema/grupo/{id}` | Excluir   |

### Frontend (Zod)

- `grupoDtoSchema`, `grupoRegisterSchema`, `grupoUpdateSchema`, `grupoSearchSchema`

## Dependências

- `bc-identity` (grupos, roles), `bc-plataforma/roles` (catálogo)
- Consumido por: usuario-sistema, usuario-autenticado
- Guard: `ROLES.GRUPOS`

## Testes

- `GrupoSistemaServiceImplTest`, `GrupoSistemaControllerTest`
- Frontend: `grupo-*-schema.test.ts`

## Implementação futura

- Grupos por tenant
