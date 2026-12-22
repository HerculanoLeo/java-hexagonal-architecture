# Páginas comuns

| Rota/Componente | Conteúdo |
|-----------------|----------|
| `/unauthorized` | "Acesso negado" / "Você não tem permissão para acessar esta página." / link "Voltar ao início" |
| `notFoundComponent` (raiz) | "Página não encontrada" / "404" / link "Ir para o início" |
| `errorComponent` (raiz) | "Algo deu errado" + mensagem + código `uid` quando `ApiHttpError` / botões "Tentar novamente" (`router.invalidate()`) e "Ir para o início" |
| `GET /health` | `200 { "status": "UP" }` |

Todas usam `auth-layout` (sem shell), exceto erros dentro de `_auth`, que renderizam dentro do shell.
