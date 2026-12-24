import type { ButtonColors, ThemePalette } from '@/entities/platform-settings';

export const paletteFieldGroups: Array<{
	title: string;
	fields: Array<{ key: keyof ThemePalette; label: string }>;
}> = [
	{
		title: 'Cabeçalho',
		fields: [
			{ key: 'shellGradientFrom', label: 'Gradiente (início)' },
			{ key: 'shellGradientTo', label: 'Gradiente (fim)' },
			{ key: 'shellForeground', label: 'Texto' },
			{ key: 'shellMutedForeground', label: 'Texto secundário' },
		],
	},
	{
		title: 'Botões e destaques',
		fields: [
			{ key: 'primaryBg', label: 'Primária' },
			{ key: 'primaryForeground', label: 'Texto da primária' },
			{ key: 'secondaryBg', label: 'Secundária' },
			{ key: 'secondaryForeground', label: 'Texto da secundária' },
		],
	},
	{
		title: 'Menu',
		fields: [
			{ key: 'menuTitleActiveForeground', label: 'Título ativo' },
			{ key: 'menuItemHoverBg', label: 'Item (hover)' },
			{ key: 'menuItemActiveBg', label: 'Item ativo' },
			{ key: 'menuItemActiveForeground', label: 'Texto do item ativo' },
			{ key: 'menuSubmenuHoverBg', label: 'Submenu (hover)' },
			{ key: 'menuSubmenuActiveBg', label: 'Submenu ativo' },
			{ key: 'menuSubmenuActiveForeground', label: 'Texto do submenu ativo' },
		],
	},
];

export const buttonColorFields: Array<{
	key: keyof ButtonColors;
	label: string;
}> = [
	{ key: 'saveBg', label: 'Salvar' },
	{ key: 'saveHover', label: 'Salvar (hover)' },
	{ key: 'activateBg', label: 'Ativar' },
	{ key: 'activateHover', label: 'Ativar (hover)' },
	{ key: 'backBg', label: 'Voltar' },
	{ key: 'backHover', label: 'Voltar (hover)' },
	{ key: 'backForeground', label: 'Texto do voltar' },
	{ key: 'deleteBg', label: 'Excluir' },
	{ key: 'deleteHover', label: 'Excluir (hover)' },
];
