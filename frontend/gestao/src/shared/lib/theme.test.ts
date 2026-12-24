import { describe, expect, it } from 'vitest';

import {
	ResolvedTheme,
	ThemePreference,
	parseThemePreference,
	resolveTheme,
	ssrThemeClass,
} from './theme';

describe('theme', () => {
	it('aceita só valores conhecidos do cookie', () => {
		for (const preference of Object.values(ThemePreference)) {
			expect(parseThemePreference(preference)).toBe(preference);
		}
		expect(parseThemePreference('<script>')).toBe(ThemePreference.SYSTEM);
		expect(parseThemePreference(undefined)).toBe(ThemePreference.SYSTEM);
	});

	it('classe do SSR: dark só quando explícito', () => {
		expect(ssrThemeClass(ThemePreference.DARK)).toBe(ResolvedTheme.DARK);
		expect(ssrThemeClass(ThemePreference.LIGHT)).toBeUndefined();
		expect(ssrThemeClass(ThemePreference.SYSTEM)).toBeUndefined();
	});

	it('resolve preferência explícita', () => {
		expect(resolveTheme(ThemePreference.DARK)).toBe(ResolvedTheme.DARK);
		expect(resolveTheme(ThemePreference.LIGHT)).toBe(ResolvedTheme.LIGHT);
	});
});
