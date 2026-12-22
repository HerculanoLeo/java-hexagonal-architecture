# Usuários Online (`/administracao/seguranca/usuarios-online`)

Entity: `session` (Prisma `AuthSession`). Permissão: `seguranca-usuarios-ativos-sistemas` (rota e server fns).

- **Dados:** sessões não expiradas agrupadas por `subject`: `{ subject, name, email, sessionCount, lastActivityAt, sessions[{ id, ipAddress, userAgent, createdAt, expiresAt, lastSeenAt }] }`, ordenadas por última atividade desc. `refetchInterval` 30 s.
- **Tabela** (`DataTable` com linhas expansíveis — *correção*: antes `<table>` manual):
  - Linha: expandir, Nome, E-mail, Sessões, Última atividade, ação "Revogar todas".
  - Sub-linha: IP, Dispositivo (UA truncado), Início, Expiração, ação "Revogar" (sufixo "(sua sessão)" na sessão atual).
- **Confirmação:** dialog; aviso "Atenção: esta ação inclui sua sessão atual e você será desconectado." quando aplicável.
- **Revogar sessão:** apaga a `AuthSession` (imediato). Não derruba outras sessões no IdP (*correção*).
- **Revogar todas:** `DELETE /seguranca/sessoes/{subject}` (logout global no IdP) + apaga todas as sessões do subject.
- Se afetar a sessão atual: toast "Sessão encerrada" → navegação para `/login`.
