# Identity (Keycloak)

## Classificação

- **DDD:** Core (subcamada interna)
- **Camada:** backend

## Responsabilidade

Camada anti-corrupção sobre o Keycloak. Executa operações de usuários, grupos, roles e client API sem expor detalhes do
IdP aos demais módulos.

## Regras de negócio

- Roles de negócio são **client roles** do resource client (`api.oauth.keycloak.resource-client-id`, padrão
  `starter`). `KeycloakResourceClient` resolve e cacheia o UUID do client (descartado em `RefreshScopeRefreshedEvent`);
  roles, grupos e admin role do usuário usam `roles().clientLevel(uuid)` — nunca realm roles.
- Usuários **não** recebem mais atributos `application.*`: tipo de acesso e tenant ficam nas tabelas locais de cada tipo
  (`plataforma.tb_sistema_usuario`, `identity.tb_client_api`). Grupos mantêm `application.type`/`relacionadoId` como
  metadado de catálogo; client roles mantêm `application.type` para filtrar roles por tipo.
- Flag `main` (persistida em `bc-plataforma`) → `UsuarioProviderPort.updateAdminRole` atribui/remove a client role
  `admin` **diretamente no usuário** (não no grupo).
- Client API (service account): client no Keycloak + linha em `identity.tb_client_api` (`id_client`, `client_id`,
  `id_service_account`, `tipo`, `id_relacionado`), criada na mesma operação com compensação (remove o client se a
  gravação local falhar). `updateRelacionadoId`/`inativar`/`delete` publicam `ClientApiAcessoAlteradoEvent`.
- Senhas validadas via Passay (`PasswordConstraintPassyAdapter`).
- Sem controllers REST públicos — consumido por `domain-backoffice`, `domain-authorize` e `domain-security` (invalidação
  de sessões).

## Estrutura de código

```
backend/domain-identity/src/main/java/com/lodh8/starter/identity/
  usuario/app/UsuarioService.java
  usuario/app/impl/UsuarioServiceImpl.java
  grupos/app/GrupoService.java
  roles/app/RoleProviderPort.java
  clientapi/                # Keycloak + identity.tb_client_api (JPA/Liquibase)
  infra/keycloak/KeycloakResourceClient.java  # UUID do resource client (cache + refresh)
  infra/                    # Keycloak Admin Client, mappers, cache
  infra/attribute/          # Named interface: infra-attributes
```

## Onde encontrar

| Artefato          | Path                                                            |
|-------------------|-----------------------------------------------------------------|
| Usuario service   | `domain-identity/.../usuario/app/impl/UsuarioServiceImpl.java`  |
| Grupo service     | `domain-identity/.../grupos/app/impl/GrupoServiceImpl.java`     |
| Role provider     | `domain-identity/.../roles/app/port/RoleProviderPort.java`      |
| Keycloak adapters | `domain-identity/.../infra/`                                    |
| Modulith config   | `domain-identity/.../identity/package-info.java`                |
| Tests             | `domain-identity/src/test/java/.../UsuarioServiceImplTest.java` |

## Contratos

### Named interfaces (Modulith)

- `identity::usuarios`, `identity::usuarios-domain`
- `identity::grupos`, `identity::grupos-domain`
- `identity::roles`, `identity::roles-domain`
- `identity::infra-attributes`
- `identity::clientapi-app`, `identity::clientapi-domain`, `identity::clientapi-events`

### Liquibase

- `bc-identity/src/main/resources/db/changelog/identity/` — schema `identity` + `identity.tb_client_api`
  (incluído no master antes de `plataforma`).

### Domain records

- `UsuarioRegister`, `UsuarioUpdate` em `identity/usuario/domain/`

## Dependências

- **Módulos:** `shared-kernel` apenas
- **Externos:** Keycloak Admin Client, OAuth2

## Testes

- `UsuarioServiceImplTest`, testes de mappers/adapters em `bc-identity/src/test/`
- `KeycloakResourceClientTest`, `ClientApiRepositoryAdapterTest`, `ClientApiServiceImplTest` (compensação, eventos)

## Implementação futura

- Sincronização bidirecional com multi-tenant quando `domain-tenant` existir
- Eventos de identity publicados para auditoria
