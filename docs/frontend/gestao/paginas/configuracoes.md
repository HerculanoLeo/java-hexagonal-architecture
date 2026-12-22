# Configurações (`/administracao/configuracoes`)

Entity: `platform-settings` (Prisma, BFF). Permissão: `configuracao-sistemas` (rota **e** server fn de escrita).

## Modelo

```ts
PlatformSettings {
  projectName: string        // min 1
  appTitle: string           // min 1
  menuLayout: 'hybrid' | 'sidebar'
  logoSource: 'static' | 'external'
  logoUrl: string | null     // obrigatório (URL) se external
  buttonColors: { saveBg, saveHover, activateBg, activateHover, backBg, backHover, backForeground, deleteBg, deleteHover }
  themeColors: Record<'light'|'dark', {
    shellGradientFrom, shellGradientTo, shellForeground, shellMutedForeground,
    primaryBg, primaryForeground, secondaryBg, secondaryForeground,
    menuTitleActiveForeground, menuItemHoverBg, menuItemActiveBg, menuItemActiveForeground,
    menuSubmenuHoverBg, menuSubmenuActiveBg, menuSubmenuActiveForeground
  }>
}
```

Cores: `#RRGGBB` → "Informe uma cor válida no formato #RRGGBB.". Persistido com `buttonColors`/`themeColors` em colunas JSON validadas pelo mesmo schema (*correção*: elimina 7 mapeamentos manuais). Os nomes de campo do form são os paths do objeto (`themeColors.light.primaryBg`).

## UI

1. **Identidade:** Nome do projeto, Título da aplicação.
2. **Navegação:** Layout do menu (Híbrido / Sidebar).
3. **Logo:** origem (Padrão / URL externa), URL condicional, preview.
4. **Cores do tema:** abas Claro/Escuro com os 15 campos + preview (shell + menu + botões primário/secundário).
5. **Botões de ação:** 9 cores + preview dos 4 botões.

Salvar → toast "Configurações salvas" → invalida branding e `router.invalidate()` (shell reflete na hora).

## Regras

- Leitura não cria linha; sem registro → defaults em memória.
- Escrita: upsert + invalidação do cache de branding.
