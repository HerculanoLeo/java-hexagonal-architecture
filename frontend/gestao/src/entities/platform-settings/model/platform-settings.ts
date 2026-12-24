import {z} from 'zod';

import {ResolvedTheme} from '@/shared/lib/theme';
import type {ValueOf} from '@/shared/lib/types';

export const PLATFORM_SETTINGS_ID = 'default';
export const STATIC_LOGO_SRC = '/logo192.png';

/** Espelha o enum `MenuLayout` do Prisma. */
export const MenuLayout = {
	HYBRID: 'hybrid',
	SIDEBAR: 'sidebar',
} as const;
export type MenuLayout = ValueOf<typeof MenuLayout>;

export const menuLayoutSchema = z.enum(MenuLayout);

export const MENU_LAYOUT_LABEL: Record<MenuLayout, string> = {
	[MenuLayout.HYBRID]: 'Híbrido (menu superior + lateral)',
	[MenuLayout.SIDEBAR]: 'Sidebar (menu lateral fixo)',
};

/** Espelha o enum `LoginMode` do Prisma. */
export const LoginMode = {
	PORTAL: 'portal',
	DIRECT: 'direct',
} as const;
export type LoginMode = ValueOf<typeof LoginMode>;

export const loginModeSchema = z.enum(LoginMode);

export const LOGIN_MODE_LABEL: Record<LoginMode, string> = {
	[LoginMode.PORTAL]: 'Tela de login da plataforma',
	[LoginMode.DIRECT]: 'Direto no Keycloak',
};

/** Espelha o enum `LogoSource` do Prisma. */
export const LogoSource = {
	STATIC: 'static',
	EXTERNAL: 'external',
} as const;
export type LogoSource = ValueOf<typeof LogoSource>;

export const logoSourceSchema = z.enum(LogoSource);

export const LOGO_SOURCE_LABEL: Record<LogoSource, string> = {
	[LogoSource.STATIC]: 'Padrão',
	[LogoSource.EXTERNAL]: 'URL externa',
};

export const hexColorSchema = z
	.string()
	.trim()
	.regex(/^#[0-9A-Fa-f]{6}$/, 'Informe uma cor válida no formato #RRGGBB.');

export const buttonColorsSchema = z.object({
	saveBg: hexColorSchema,
	saveHover: hexColorSchema,
	activateBg: hexColorSchema,
	activateHover: hexColorSchema,
	backBg: hexColorSchema,
	backHover: hexColorSchema,
	backForeground: hexColorSchema,
	deleteBg: hexColorSchema,
	deleteHover: hexColorSchema,
});

export const themePaletteSchema = z.object({
	primaryBg: hexColorSchema,
	primaryForeground: hexColorSchema,
	secondaryBg: hexColorSchema,
	secondaryForeground: hexColorSchema,
	shellGradientFrom: hexColorSchema,
	shellGradientTo: hexColorSchema,
	shellForeground: hexColorSchema,
	shellMutedForeground: hexColorSchema,
	menuTitleActiveForeground: hexColorSchema,
	menuItemHoverBg: hexColorSchema,
	menuItemActiveBg: hexColorSchema,
	menuItemActiveForeground: hexColorSchema,
	menuSubmenuHoverBg: hexColorSchema,
	menuSubmenuActiveBg: hexColorSchema,
	menuSubmenuActiveForeground: hexColorSchema,
});

export const themeColorsSchema = z.object({
	[ResolvedTheme.LIGHT]: themePaletteSchema,
	[ResolvedTheme.DARK]: themePaletteSchema,
});

export type ButtonColors = z.infer<typeof buttonColorsSchema>;
export type ThemePalette = z.infer<typeof themePaletteSchema>;
export type ThemeColors = z.infer<typeof themeColorsSchema>;

/** Form/payload de Configurações. */
export const platformSettingsSchema = z
	.object({
		projectName: z.string().trim().min(1, 'Informe o nome do projeto.'),
		appTitle: z.string().trim().min(1, 'Informe o título da aplicação.'),
		menuLayout: menuLayoutSchema,
		loginMode: loginModeSchema,
		logoSource: logoSourceSchema,
		logoUrl: z.string().trim(),
		buttonColors: buttonColorsSchema,
		themeColors: themeColorsSchema,
	})
	.superRefine((value, ctx) => {
		if (value.logoSource !== LogoSource.EXTERNAL) return;
		if (!value.logoUrl) {
			ctx.addIssue({
				code: 'custom',
				path: ['logoUrl'],
				message: 'Informe a URL da logo.',
			});
		} else if (!/^https?:\/\//i.test(value.logoUrl)) {
			ctx.addIssue({
				code: 'custom',
				path: ['logoUrl'],
				message: 'Informe uma URL http(s) válida.',
			});
		}
	});

export type PlatformSettingsInput = z.input<typeof platformSettingsSchema>;
export type PlatformSettingsValues = z.output<typeof platformSettingsSchema>;

export interface PlatformSettings extends PlatformSettingsValues {
	logoSrc: string;
	updatedAt: string;
}

/** Subconjunto público (layout, login) — sem dados administrativos. */
export interface Branding {
	projectName: string;
	appTitle: string;
	menuLayout: MenuLayout;
	loginMode: LoginMode;
	logoSrc: string;
	buttonColors: ButtonColors;
	themeColors: ThemeColors;
}

export const DEFAULT_BUTTON_COLORS: ButtonColors = {
	saveBg: '#059669',
	saveHover: '#047857',
	activateBg: '#2563eb',
	activateHover: '#1d4ed8',
	backBg: '#f1f5f9',
	backHover: '#e2e8f0',
	backForeground: '#1e3a8a',
	deleteBg: '#dc2626',
	deleteHover: '#b91c1c',
};

export const DEFAULT_THEME_COLORS: ThemeColors = {
	[ResolvedTheme.LIGHT]: {
		primaryBg: '#1e40af',
		primaryForeground: '#ffffff',
		secondaryBg: '#eff6ff',
		secondaryForeground: '#1e3a8a',
		shellGradientFrom: '#2563eb',
		shellGradientTo: '#1e3a8a',
		shellForeground: '#ffffff',
		shellMutedForeground: '#bfdbfe',
		menuTitleActiveForeground: '#1e40af',
		menuItemHoverBg: '#eff6ff',
		menuItemActiveBg: '#dbeafe',
		menuItemActiveForeground: '#1e3a8a',
		menuSubmenuHoverBg: '#f0f9ff',
		menuSubmenuActiveBg: '#dbeafe',
		menuSubmenuActiveForeground: '#1e3a8a',
	},
	[ResolvedTheme.DARK]: {
		primaryBg: '#3b82f6',
		primaryForeground: '#0f172a',
		secondaryBg: '#334155',
		secondaryForeground: '#f1f5f9',
		shellGradientFrom: '#1e3a8a',
		shellGradientTo: '#0f172a',
		shellForeground: '#f8fafc',
		shellMutedForeground: '#94a3b8',
		menuTitleActiveForeground: '#93c5fd',
		menuItemHoverBg: '#1e293b',
		menuItemActiveBg: '#1e40af',
		menuItemActiveForeground: '#f8fafc',
		menuSubmenuHoverBg: '#334155',
		menuSubmenuActiveBg: '#1d4ed8',
		menuSubmenuActiveForeground: '#f8fafc',
	},
};

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsValues = {
	projectName: 'Starter',
	appTitle: 'Starter',
	menuLayout: MenuLayout.HYBRID,
	loginMode: LoginMode.PORTAL,
	logoSource: LogoSource.STATIC,
	logoUrl: '',
	buttonColors: DEFAULT_BUTTON_COLORS,
	themeColors: DEFAULT_THEME_COLORS,
};

export function resolveLogoSrc(settings: {
	logoSource: LogoSource;
	logoUrl?: string | null;
}) {
	return settings.logoSource === LogoSource.EXTERNAL && settings.logoUrl
		? settings.logoUrl
		: STATIC_LOGO_SRC;
}

export function toBranding(settings: PlatformSettings): Branding {
	return {
		projectName: settings.projectName,
		appTitle: settings.appTitle,
		menuLayout: settings.menuLayout,
		loginMode: settings.loginMode,
		logoSrc: settings.logoSrc,
		buttonColors: settings.buttonColors,
		themeColors: settings.themeColors,
	};
}

/** JSON do banco → valor válido (campos ausentes/inválidos caem no default). */
export function parseButtonColors(value: unknown): ButtonColors {
	const base = value && typeof value === 'object' ? value : {};
	const result = buttonColorsSchema.safeParse({
		...DEFAULT_BUTTON_COLORS,
		...base,
	});
	return result.success ? result.data : DEFAULT_BUTTON_COLORS;
}

export function parseThemeColors(value: unknown): ThemeColors {
	const base = (value && typeof value === 'object' ? value : {}) as Partial<
		Record<ResolvedTheme, unknown>
	>;
	const palette = (mode: ResolvedTheme) => {
		const raw = base[mode] && typeof base[mode] === 'object' ? base[mode] : {};
		const result = themePaletteSchema.safeParse({
			...DEFAULT_THEME_COLORS[mode],
			...raw,
		});
		return result.success ? result.data : DEFAULT_THEME_COLORS[mode];
	};
	return {
		[ResolvedTheme.LIGHT]: palette(ResolvedTheme.LIGHT),
		[ResolvedTheme.DARK]: palette(ResolvedTheme.DARK),
	};
}
