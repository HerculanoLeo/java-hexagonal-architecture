import { describe, expect, it } from 'vitest';

import { ResolvedTheme } from '@/shared/lib/theme';

import {
	DEFAULT_BUTTON_COLORS,
	DEFAULT_THEME_COLORS,
} from '../model/platform-settings';
import { brandingToCss } from './branding-css';

describe('brandingToCss', () => {
	it('gera :root (claro + botões) e .dark', () => {
		const css = brandingToCss({
			buttonColors: DEFAULT_BUTTON_COLORS,
			themeColors: DEFAULT_THEME_COLORS,
		});
		expect(css).toMatch(/^:root\{/);
		expect(css).toContain(
			`--primary:${DEFAULT_THEME_COLORS[ResolvedTheme.LIGHT].primaryBg}`,
		);
		expect(css).toContain(`--btn-save-bg:${DEFAULT_BUTTON_COLORS.saveBg}`);
		expect(css).toContain(
			`.${ResolvedTheme.DARK}{--primary:${DEFAULT_THEME_COLORS[ResolvedTheme.DARK].primaryBg}`,
		);
	});

	it('neutraliza valores que não são cor (evita injeção de CSS)', () => {
		const css = brandingToCss({
			buttonColors: {
				...DEFAULT_BUTTON_COLORS,
				saveBg: 'red}</style><script>',
			},
			themeColors: DEFAULT_THEME_COLORS,
		});
		expect(css).toContain('--btn-save-bg:initial');
		expect(css).not.toContain('<script>');
	});
});
