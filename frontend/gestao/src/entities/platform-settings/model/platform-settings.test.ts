import {describe, expect, it} from 'vitest';

import {ResolvedTheme} from '@/shared/lib/theme';

import {
    DEFAULT_BUTTON_COLORS,
    DEFAULT_PLATFORM_SETTINGS,
    DEFAULT_THEME_COLORS,
    LoginMode,
    LogoSource,
    parseButtonColors,
    parseThemeColors,
    platformSettingsSchema,
    resolveLogoSrc,
    STATIC_LOGO_SRC,
    toBranding,
} from './platform-settings';

const { LIGHT, DARK } = ResolvedTheme;

describe('platform-settings', () => {
	it('defaults são válidos', () => {
		expect(
			platformSettingsSchema.safeParse(DEFAULT_PLATFORM_SETTINGS).success,
		).toBe(true);
	});

	it('valida loginMode e expõe no branding público', () => {
		expect(
			platformSettingsSchema.safeParse({
				...DEFAULT_PLATFORM_SETTINGS,
				loginMode: LoginMode.DIRECT,
			}).success,
		).toBe(true);
		expect(
			platformSettingsSchema.safeParse({
				...DEFAULT_PLATFORM_SETTINGS,
				loginMode: 'invalido',
			}).success,
		).toBe(false);
		expect(
			toBranding({
				...DEFAULT_PLATFORM_SETTINGS,
				loginMode: LoginMode.DIRECT,
				logoSrc: STATIC_LOGO_SRC,
				updatedAt: new Date(0).toISOString(),
			}).loginMode,
		).toBe(LoginMode.DIRECT);
	});

	it('valida cores #RRGGBB com a mensagem do spec, pelo path aninhado', () => {
		const result = platformSettingsSchema.safeParse({
			...DEFAULT_PLATFORM_SETTINGS,
			themeColors: {
				...DEFAULT_THEME_COLORS,
				[DARK]: { ...DEFAULT_THEME_COLORS[DARK], primaryBg: 'azul' },
			},
		});
		expect(result.error?.issues).toEqual([
			expect.objectContaining({
				path: ['themeColors', DARK, 'primaryBg'],
				message: 'Informe uma cor válida no formato #RRGGBB.',
			}),
		]);
	});

	it('logo externa exige URL http(s)', () => {
		const external = {
			...DEFAULT_PLATFORM_SETTINGS,
			logoSource: LogoSource.EXTERNAL,
		};
		expect(
			platformSettingsSchema.safeParse({ ...external, logoUrl: '' }).error
				?.issues[0].message,
		).toBe('Informe a URL da logo.');
		expect(
			platformSettingsSchema.safeParse({
				...external,
				logoUrl: 'javascript:alert(1)',
			}).error?.issues[0].message,
		).toBe('Informe uma URL http(s) válida.');
		expect(
			platformSettingsSchema.safeParse({
				...external,
				logoUrl: 'https://cdn/logo.png',
			}).success,
		).toBe(true);
	});

	it('resolve a origem da logo', () => {
		expect(
			resolveLogoSrc({ logoSource: LogoSource.STATIC, logoUrl: 'https://x' }),
		).toBe(STATIC_LOGO_SRC);
		expect(
			resolveLogoSrc({ logoSource: LogoSource.EXTERNAL, logoUrl: 'https://x' }),
		).toBe('https://x');
		expect(
			resolveLogoSrc({ logoSource: LogoSource.EXTERNAL, logoUrl: '' }),
		).toBe(STATIC_LOGO_SRC);
	});

	it('JSON do banco: completa campos ausentes e descarta inválidos', () => {
		expect(parseButtonColors({ saveBg: '#000000' })).toEqual({
			...DEFAULT_BUTTON_COLORS,
			saveBg: '#000000',
		});
		expect(parseButtonColors({ saveBg: 'x' })).toEqual(DEFAULT_BUTTON_COLORS);
		expect(parseButtonColors(null)).toEqual(DEFAULT_BUTTON_COLORS);
		expect(
			parseThemeColors({ [LIGHT]: { primaryBg: '#111111' }, [DARK]: 'x' }),
		).toEqual({
			[LIGHT]: { ...DEFAULT_THEME_COLORS[LIGHT], primaryBg: '#111111' },
			[DARK]: DEFAULT_THEME_COLORS[DARK],
		});
	});
});
