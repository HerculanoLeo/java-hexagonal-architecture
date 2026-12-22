# Shell autenticado (`_auth` layout)

## Carga

`_auth/route.tsx`:
- `beforeLoad`: `getViewer()` (server fn). Sem sessão → `/login?redirect`. Retorna `{ viewer }` ao contexto.
- `loader`: `navigationQueryOptions()` (menu filtrado por role no servidor) + `viewerProfileQueryOptions()` (nome/grupo para o user menu).
- Rotas filhas: `beforeLoad: requireRoles(SISTEMAS.X)` — checagem síncrona sobre `context.viewer`.

## Layouts (`PlatformSettings.menuLayout`)

| Modo | Desktop (≥ lg) | Mobile |
|------|----------------|--------|
| `hybrid` | Topbar + menubar horizontal (dropdowns com submenus) | Drawer à esquerda |
| `sidebar` | Topbar + sidebar fixa `w-72` | Drawer à esquerda |

## Topbar

Hamburger (mobile) · logo (link `/`) · seletor de tema · user menu.

## Menu

- Itens com `Link` do router (preload `intent`); `externalUrl` em nova aba.
- Ativo: `path === route || path.startsWith(route + '/')`; `aria-current="page"`.
- Sidebar/drawer: grupos expansíveis; o grupo que contém a rota ativa inicia aberto (*correção*).
- Ícones lucide por nome (`Activity`, `Building2`, `History`, `Settings`, `Shield`, `ShieldCheck`, `UserRound`, `Users`).

## User menu

Avatar com iniciais, nome + grupo. Itens: "Meu Perfil" → `/me`; "Sair" (vermelho) → dialog "Deseja sair?" / "Ao confirmar, seu usuário vai sair da área logada do sistema." → logout.

## Tema

Claro / Escuro / Sistema (dropdown radio, ícones Sun/Moon/Monitor).

## Footer

"© {ano} {projectName}. Todos os direitos reservados." · "Versão {VERSION}".

## Conteúdo

`ContentLayout { breadcrumbs, title?, actions?, children }` — breadcrumbs com `Link`, título do documento "Página · App" (via `head()` da rota quando possível).
