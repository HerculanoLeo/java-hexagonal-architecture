# Usuários

Entity: `usuario`. Permissão: `usuarios-sistemas`. Breadcrumb base: Administração → Acesso → Usuários.

## Lista `/administracao/acesso/usuarios`

- **Search (URL):** `nome?`, `email?`, `status?: 'A'|'I'`, `page` (default 1), `sort?` (`nome`|`status`), `order?` (`asc`|`desc`).
- **Loader:** `usuariosQueryOptions({ nome, email, status })` → `GET /sistema/usuario`.
- **Toolbar:** filtros Nome, E-mail, Status (Todos/Ativo/Inativo), "Buscar", "Limpar"; botão "Adicionar" → `novo`.
- **Tabela** (paginação client-side, 10/página):

| Coluna | Ordenável | Conteúdo |
|--------|-----------|----------|
| Nome | sim | nome + badge "Principal" se `main` |
| E-mail | não | email |
| Status | sim | `StatusBadge` Ativo/Inativo |
| Ações | não | link Editar |

## Novo `/novo`

Loader: grupos (`GET /sistema/grupo`).

| Campo | Zod | SentinelFlow (`UsuarioSistemaRegisterValidator`) |
|-------|-----|--------------------------------------------------|
| `nome` | `trim().min(1,'nome é obrigatório').min(2,'nome deve ter ao menos 2 caracteres')` | `isNotBlank("nome é obrigatório")`, `lengthMin(2, ...)` |
| `email` | `trim().min(1,'e-mail é obrigatório').email('e-mail inválido')`, lowercase | `isNotBlank`, `email("e-mail inválido")` |
| `grupoId` | obrigatório se `!main` → "grupo é obrigatório" | idem |
| `senha` | opcional (vazio = backend envia e-mail de primeiro acesso) | — |
| `main` | boolean, default false | — |

- Select de grupo: opção "Sem grupo" só quando `main` (valor sentinela `__none__` → enviado como ausente).
- Sucesso: toast "Usuário cadastrado", invalida lista, navega para a lista.

## Editar `/$usuarioId`

Loader: usuário (`GET /{id}` + `GET /{id}/grupo`, 404 → sem grupo) + grupos.

| Campo | Zod | SentinelFlow (`UsuarioSistemaUpdateValidator`) |
|-------|-----|------------------------------------------------|
| `nome` | igual ao cadastro | `isNotBlank`, `lengthMin(2)` |
| `email` | somente leitura | — |
| `grupoId` | obrigatório se `!main` | idem |
| `status` | somente leitura | — |
| `main` | boolean | — |

- `main && sem grupo` → envia `grupoId: ""` (backend remove grupos no IdP).
- **Ações** (ocultas quando `usuario.id === viewer` — comparação pelo `subject`/id do backend `/auth/me`):
  - "Redefinir senha" → confirmação → `PUT /{id}/reset-password` → toast "Redefinição de senha enviada".
  - "Inativar" (se ativo) → confirmação → `DELETE /{id}/inativar` → toast "Usuário inativado".
  - "Ativar" (se inativo) → confirmação → `PUT /{id}/ativar` → toast "Usuário ativado".
- Salvar → `PUT /{id}` → toast "Usuário atualizado" → lista.

## Aceite

- Filtros sobrevivem a refresh e voltar.
- Erros SentinelFlow (`nome`, `email`, `grupoId`) aparecem no campo.
