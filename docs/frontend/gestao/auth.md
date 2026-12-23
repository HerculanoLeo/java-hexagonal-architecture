# Auth — OIDC server-side

Implementação própria com `openid-client` + sessões Prisma (substituiu o better-auth da versão anterior). Qualquer provider OIDC compatível com discovery (Keycloak é o padrão do repositório).
Tokens **nunca** chegam ao browser; o browser só recebe um cookie httpOnly com o id opaco da sessão.

## Configuração (env)

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `OIDC_ISSUER` | sim | Issuer (discovery em `/.well-known/openid-configuration`) |
| `OIDC_CLIENT_ID` | sim | Client confidencial |
| `OIDC_CLIENT_SECRET` | não | Secret (omitido = client público + PKCE) |
| `OIDC_SCOPES` | não | Padrão `openid profile email` |
| `OIDC_ROLES_CLAIMS` | não | Paths de claims de role, separados por vírgula. Padrão `resource_access.starter.roles` (client roles do client de audiência; alinhar com `api.oauth.keycloak.resource-client-id` do backend) |
| `APP_URL` | sim | Origem pública do app (redirect_uri = `${APP_URL}/api/auth/callback`) |
| `SESSION_SECRET` | sim (≥ 32) | Chave de criptografia de tokens (AES-256-GCM) e do cookie de transação |
| `SESSION_COOKIE_NAME` | não | Padrão `__Host-gestao.sid` em produção (exige HTTPS) e `gestao.sid` fora dela |
| `SESSION_MAX_AGE_SECONDS` | não | Padrão 8 h (limitado pela expiração do refresh token) |
| `BACKEND_URL` | sim | Base da API Java (ex.: `http://localhost:9000/api/v1`) |
| `DATABASE_URL` | sim | PostgreSQL do BFF (usuário de aplicação, DML); o schema vem da URL (`?schema=gestao`) |
| `DATABASE_MIGRATION_URL` | não | PostgreSQL usado só pelo Prisma CLI (`migrate deploy` e grant pós-migrate, DDL). Sem ela, usa `DATABASE_URL` |
| `DATABASE_APP_ROLE` | não | Role que recebe `GRANT` no schema após `migrate deploy`; padrão: username de `DATABASE_URL` |
| `APP_TIME_ZONE` | não | Fuso dos filtros de data e da exibição de datas. Padrão `America/Sao_Paulo` |
| `VERSION` | não | Exibida no rodapé |

No Keycloak: registrar `${APP_URL}/api/auth/callback` como redirect URI e `${APP_URL}/login` como post-logout redirect URI.
O client `webapp` usa `fullScopeAllowed: false`, scope mapping para as client roles do `starter` e audience mapper
`starter` — o access token só carrega `resource_access.starter.roles` (+ `offline_access`).

## Fluxo

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as "BFF (Start)"
    participant I as "IdP (OIDC)"
    participant A as "Backend Java"
    B->>S: "GET /api/auth/login?redirect=/x"
    S->>S: "gera state, nonce, code_verifier; cookie de transacao criptografado (10 min)"
    S-->>B: "302 authorization_endpoint (PKCE S256)"
    B->>I: login
    I-->>B: "302 /api/auth/callback?code&state"
    B->>S: callback
    S->>I: "token endpoint (code + verifier)"
    I-->>S: "id_token, access_token, refresh_token"
    S->>S: "valida id_token (assinatura, iss, aud, nonce)"
    S->>A: "GET /auth/me (tipo de acesso; falha = null)"
    S->>S: "cria AuthSession (tokens AES-GCM, applicationType) + cookie gestao.sid"
    S->>A: "POST /seguranca/historico-logins (nao bloqueia)"
    S-->>B: "302 redirect (somente path relativo)"
```

## Sessão por request

1. `authMiddleware` lê `gestao.sid` → busca `AuthSession` (cache por processo de 5 s; revogação apaga a linha → no máximo 5 s de atraso na mesma instância).
2. Se o access token expira em < 30 s, faz refresh (lock por sessão para requisições concorrentes) e reconsulta `GET /auth/me` para atualizar `applicationType`. Falha de refresh = sessão inválida → apaga linha + cookie.
3. Roles extraídas dos claims do access token (fallback id_token) via `OIDC_ROLES_CLAIMS`. O token é emitido pelo IdP e obtido no back-channel; claims do access token são lidos sem nova verificação de assinatura (o id_token é verificado no callback).
4. `applicationType` (`ST`/`CL`/`AN`) vem da coluna `AuthSession.applicationType` — o tipo de acesso e o tenant são decididos pelo backend a partir das tabelas locais, nunca por claim do token.
5. `lastSeenAt` atualizado no máximo 1x/min (atividade em Usuários Online).

`Viewer` exposto ao app: `{ sessionId, subject, name, email, roles, applicationType }`.

## Logout

`POST /api/auth/logout` (form, mesma origem) → apaga `AuthSession` + cookie → 302 para `end_session_endpoint` com `id_token_hint`, `client_id` e `post_logout_redirect_uri=${APP_URL}/login`. Sem `end_session_endpoint` → 302 `/login`.

## Revogação (Usuários Online)

- **Uma sessão:** apaga a linha `AuthSession` (efeito imediato no BFF). Não chama o IdP — outras sessões do usuário continuam válidas. *Correção:* antes revogar 1 sessão derrubava todas no Keycloak.
- **Todas do usuário:** `DELETE /seguranca/sessoes/{subject}` no backend (logout global no IdP) + apaga todas as linhas do `subject`.

## Erros

| Situação | Comportamento |
|----------|---------------|
| Sem sessão em rota `_auth` | redirect `/login?redirect=<href>` |
| Sem role | redirect `/unauthorized` |
| Backend 401 | sessão invalidada + redirect login |
| Backend 403 | toast/`/unauthorized` conforme contexto |
| Backend 5xx / indisponível | `errorComponent` — **não** desloga |
| `redirect` externo (open redirect) | ignorado, usa `/` |

## Segurança

- Cookie de sessão: `httpOnly`, `SameSite=Lax`, `Secure` em produção, `Path=/`.
- PKCE S256 + state + nonce sempre.
- Tokens em repouso: AES-256-GCM com chave derivada de `SESSION_SECRET` (HKDF-SHA256).
- Logs nunca imprimem tokens (Prisma sem log de params).
