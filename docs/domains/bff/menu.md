# Menu

## Classificação

- **DDD:** Generic (UI config)
- **Camada:** BFF

## Responsabilidade

Árvore de navegação do AppShell (sidebar/menubar), filtrada por roles do usuário. Fallback para nós padrão quando a
tabela está vazia.

## Regras de negócio

- Montagem e filtragem **server-side** (`getNavigation`); cache de 60 s por processo.
- Nós padrão em `DEFAULT_MENU_NODES` (Administração → Acesso, Segurança, Configurações).
- Grupos sem filhos visíveis nem destino são removidos.
- Ícones lucide opcionais; rotas internas (`<Link>`) e links externos.
- Layout sidebar vs hybrid controlado por `platform-settings`.

## Onde encontrar

| Artefato     | Path                                                    |
|--------------|---------------------------------------------------------|
| Entity       | `frontend/gestao/src/entities/menu/`                    |
| Modelo/árvore | `frontend/gestao/src/entities/menu/model/menu.ts`      |
| Server fn    | `frontend/gestao/src/entities/menu/api/menu.functions.ts` |
| Leitura DB   | `frontend/gestao/src/entities/menu/api/menu.server.ts`  |
| Prisma model | `frontend/gestao/prisma/schema.prisma` → `Menu`         |
| Seed         | `frontend/gestao/prisma/seed.ts`                        |
| AppShell     | `frontend/gestao/src/widgets/app-shell/`                |

## Testes

- `entities/menu/model/menu.test.ts`

## Implementação futura

- CRUD admin de menus via UI
- Menus por tenant
