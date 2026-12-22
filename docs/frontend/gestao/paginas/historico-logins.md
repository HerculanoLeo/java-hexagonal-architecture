# Histórico de logins (`/administracao/seguranca/historico-logins`)

Entity: `historico-login`. Permissão: `seguranca-historico-login-sistemas`. Breadcrumb: Administração → Segurança → Histórico de logins.

- **Search (URL):** `de?: yyyy-MM-dd`, `ate?: yyyy-MM-dd`, `email?`, `tipo?: 'ST'|'CL'`, `relacionadoId?`, `page`, `sort?` (`dataEvento`|`nome`), `order?` (default `dataEvento desc`).
- **Request ao backend:** `dataEventoDe` = início do dia local em ISO; `dataEventoAte` = fim do dia (23:59:59.999) em ISO.
- **Filtros:** Data de, Data até, E-mail, Tipo (Todos / Sistema (ST) / Cliente (CL)), Tenant (id relacionado).
- **Tabela** (10/página):

| Coluna | Conteúdo |
|--------|----------|
| Data | `dd/MM/yyyy HH:mm` (ordenável) |
| Usuário | `nome` ou "—" (ordenável) |
| E-mail | |
| Tipo | `ST`/`USUARIO_SISTEMA` → "Sistema (ST)"; `CL`/`CLIENTE_SISTEMA` → "Cliente (CL)" |
| Tenant | `relacionadoId` (mono) |
| IP | |
| User-agent | truncado com `title` completo |

- Registro (`POST /seguranca/historico-logins`) feito pelo callback OIDC com `{ ip, userAgent, sessaoBffId, email, nome }`; falha não bloqueia login.
