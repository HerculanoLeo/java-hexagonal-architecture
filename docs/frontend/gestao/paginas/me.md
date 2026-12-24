# Meu Perfil

Entity: `viewer` (`GET/PUT /auth/me`, `GET /auth/grupo`, `PUT /auth/me/senha`).

## `/me`

- Breadcrumb: Início → Meu Perfil.
- Cards de navegação: "Meus Dados" (`UserRound`) → `/me/dados`; "Trocar Senha" (`KeyRound`) → `/me/senha`.

## `/me/dados`

- Breadcrumb: Início → Meu Perfil → Meus Dados.
- Loader: `viewerProfileQueryOptions()` = `me` + `grupo` em paralelo (grupo 404/204 → sem grupo).

| Campo | Editável | Zod | SentinelFlow / backend |
|-------|----------|-----|------------------------|
| `nome` | sim | `trim().min(1,'Informe o nome.').min(2,'nome deve ter ao menos 2 caracteres')` | `@NotBlank` + regra de nome dos validators de usuário (≥ 2) |
| `email` | não | — | — |
| `grupo` | não (fallback "Sem grupo") | — | — |
| `status` | não (label Ativo/Inativo) | — | — |

- Sucesso: toast "Dados atualizados", invalida `viewer` e `router.invalidate()` (header atualiza nome).

## `/me/senha`

| Campo | Zod | Backend |
|-------|-----|---------|
| `senhaAtual` | `min(1,'Informe a senha atual.')` | `@NotBlank`; credencial validada no IdP (400) |
| `novaSenha` | `min(1,'Informe a nova senha.')` | `@NotBlank`; política de senha do IdP (400 com `message`) |
| `confirmacaoSenha` | `min(1,'Confirme a nova senha.')` + igual a `novaSenha` → "Senha e confirmação não são iguais." | `BadRequestException` "Senha e Confirma Senha não são iguais" |

- Campos `autoComplete`: `current-password`, `new-password`, `new-password`.
- Sucesso: toast "Senha alterada — Faça login novamente com a nova senha." → logout (`POST /api/auth/logout`).
