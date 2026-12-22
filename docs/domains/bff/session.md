# Session — Usuários Online

## Classificação

- **DDD:** Supporting (segurança operacional)
- **Camada:** BFF + backend (`domain-security` para o IdP)

## Responsabilidade

Listar sessões ativas do BFF agrupadas por usuário e revogar uma sessão ou todas as sessões de um usuário.

## Regras de negócio

- Dados lidos da tabela Prisma `AuthSession` (não expiradas), agrupados por `subject`, ordenados pela última atividade.
- Exibe IP, user-agent, início e expiração; a tela atualiza a cada 30 s.
- **Revogar sessão:** apaga a `AuthSession` (efeito imediato — o cache por processo dura no máximo 5 s). Não derruba
  outras sessões no IdP.
- **Revogar todas:** `DELETE /seguranca/sessoes/{subject}` (logout global no IdP via `domain-security`) + apaga todas as
  `AuthSession` do subject.
- Se a sessão atual for afetada, o usuário é desconectado e levado ao login.
- Acesso exige `SISTEMAS.SEGURANCA_USUARIOS_ONLINE` (rota e server fns).

## Onde encontrar

| Artefato      | Path                                                          |
|---------------|---------------------------------------------------------------|
| Entity        | `frontend/gestao/src/entities/session/`                       |
| Server fns    | `entities/session/api/session.functions.ts`                   |
| Feature       | `frontend/gestao/src/features/revoke-session/`                |
| Page          | `frontend/gestao/src/pages/seguranca/ui/UsuariosOnlinePage.tsx` |
| Backend       | `DELETE /seguranca/sessoes/{identityId}` (`domain-security`)  |
| Prisma        | `AuthSession`                                                 |
| Rota          | `/administracao/seguranca/usuarios-online`                    |

## Contratos

- `UsuarioOnline`, `SessaoAtiva`, `UsuariosOnlineResult`
- Backend: `DELETE /api/v1/seguranca/sessoes/{identityId}` (roles: `admin-sistemas`,
  `seguranca-usuarios-ativos-sistemas`)

## Testes

- `entities/session/model/session.test.ts`
- Backend: `SessaoControllerTest`, `SessaoServiceImplTest`

## Relacionado

- Invalidação no IdP — [supporting/sessao.md](../supporting/sessao.md)
- Histórico de logins — [supporting/historico-login.md](../supporting/historico-login.md)
- Identity Keycloak — [core/iam/identity-keycloak.md](../core/iam/identity-keycloak.md)
