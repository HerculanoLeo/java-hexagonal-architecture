# Grupos

Entity: `grupo` + `role`. Permissão: `grupos-sistemas`. Breadcrumb base: Administração → Acesso → Grupos.

## Lista `/administracao/acesso/grupos`

- **Search (URL):** `nome?`, `page`, `sort?` (`nome`), `order?`.
- **Loader:** `gruposQueryOptions({ nome })` + `rolesQueryOptions()`.
- **Tabela:** Nome (ordenável), Permissões (badges com `role.descricao`, fallback nome), Ações (Editar).
- Botão "Adicionar".

## Novo / Editar

| Campo | Zod | SentinelFlow (`GrupoSistemaRegister/UpdateValidator`) |
|-------|-----|-------------------------------------------------------|
| `nome` | `trim().min(1,'nome é obrigatório').min(2,'nome deve ter ao menos 2 caracteres')` | `isNotBlank`, `lengthMin(2)` |
| `roles` | `array(string).min(1,'Selecione ao menos uma permissão.')` (*correção*) | — |

- Opções de roles: catálogo `GET /sistema/roles` **sem** `admin-sistemas`.
- Editar: botão "Excluir" → dialog "Excluir grupo" / "Tem certeza que deseja excluir o grupo "{nome}"? Esta ação não pode ser desfeita." → `DELETE` → toast "Grupo excluído" → lista.
- Sucesso salvar: toast "Grupo cadastrado"/"Grupo atualizado" → lista.
