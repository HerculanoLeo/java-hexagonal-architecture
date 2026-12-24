# Sessão (Keycloak) — Invalidação

## Classificação

- **DDD:** Supporting
- **Camada:** backend (`bc-seguranca`) + BFF (orquestra revogação)

## Responsabilidade

Invalidar sessões SSO no Keycloak de forma **agnóstica** a tipo de usuário (`TipoAcesso`) e tenant. Usado pelo BFF em
Usuários Online ao revogar todas as sessões de um usuário.

## Regras de negócio

- Identifica o usuário apenas pelo **identity id** do IdP (Keycloak user id).
- Remove **todas** as sessões Keycloak desse usuário (logout global no IdP).
- Não depende de `UsuarioSistema` / backoffice nem de tenant.
- Acesso: `admin` ou `seguranca-usuarios-ativos`.

## Estrutura de código

```
backend/bc-seguranca/src/main/java/com/lodh8/starter/seguranca/sessao/
  api/controller/SessaoController.java
  app/SessaoService.java
  app/impl/SessaoServiceImpl.java
```

## Onde encontrar

| Artefato   | Path                                                              |
|------------|-------------------------------------------------------------------|
| Controller | `bc-seguranca/.../sessao/api/controller/SessaoController.java` |
| Service    | `bc-seguranca/.../sessao/app/impl/SessaoServiceImpl.java`      |
| Identity   | `UsuarioService.invalidateSessions` (`bc-identity`)           |
| BFF        | `frontend/gestao/src/entities/session/api/session.functions.ts`   |

## Contratos

### REST (`/api/v1/seguranca/sessoes`)

| Método   | Path                              | Auth                                                     | Descrição              |
|----------|-----------------------------------|----------------------------------------------------------|------------------------|
| `DELETE` | `/seguranca/sessoes/{identityId}` | `admin` ou `seguranca-usuarios-ativos` | Logout global Keycloak |

## Dependências

- `bc-identity` (`UsuarioService`)
- BFF: Prisma `AuthSession.subject` (= `sub` do IdP)

## Testes

- `SessaoControllerTest`, `SessaoServiceImplTest`

## Relacionado

- [bff/session.md](../bff/session.md) — listagem/revogação das sessões do BFF
- [historico-login.md](historico-login.md) — auditoria de logins
- [core/iam/identity-keycloak.md](../core/iam/identity-keycloak.md)
