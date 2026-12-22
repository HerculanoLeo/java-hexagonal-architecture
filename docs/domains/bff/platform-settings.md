# Platform Settings

## Classificação

- **DDD:** Generic (UI config)
- **Camada:** BFF

## Responsabilidade

Branding white-label: nome do projeto, título da aplicação, logo, cores do tema (claro/escuro), cores dos botões de ação
e layout do menu (sidebar/hybrid).

## Regras de negócio

- Branding carregado no loader raiz (`getBranding`, público) e aplicado via `<style id="branding">` no `<head>` (sem
  flash no SSR). Banco indisponível → defaults (login continua acessível).
- Leitura não cria registro; sem linha → defaults em memória. Escrita faz upsert.
- `buttonColors` e `themeColors` são colunas JSON validadas pelo mesmo `platformSettingsSchema` do formulário.
- Atualização exige `SISTEMAS.CONFIGURACAO` (rota e server fn).
- Logo: estática ou URL externa http(s).

## Onde encontrar

| Artefato       | Path                                                                 |
|----------------|----------------------------------------------------------------------|
| Entity         | `frontend/gestao/src/entities/platform-settings/`                    |
| Server fns     | `entities/platform-settings/api/platform-settings.functions.ts`      |
| CSS do branding | `entities/platform-settings/lib/branding-css.ts`                    |
| Feature (form) | `frontend/gestao/src/features/platform-settings-editor/`             |
| Page           | `frontend/gestao/src/pages/configuracoes/`                           |
| Prisma         | `PlatformSettings`                                                   |
| Rota           | `/administracao/configuracoes`                                       |

## Testes

- `entities/platform-settings/model/platform-settings.test.ts`, `lib/branding-css.test.ts`

## Implementação futura

- Settings por tenant/organização
