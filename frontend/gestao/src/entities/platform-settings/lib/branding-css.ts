import { ResolvedTheme } from '@/shared/lib/theme';

import type {
	Branding,
	ButtonColors,
	ThemePalette,
} from '../model/platform-settings';

const HEX = /^#[0-9A-Fa-f]{6}$/;

function safe(color: string) {
	return HEX.test(color) ? color : 'initial';
}

export function paletteVariables(
	palette: ThemePalette,
): Record<string, string> {
	return {
		'--primary': palette.primaryBg,
		'--primary-foreground': palette.primaryForeground,
		'--secondary': palette.secondaryBg,
		'--secondary-foreground': palette.secondaryForeground,
		'--shell-gradient-from': palette.shellGradientFrom,
		'--shell-gradient-to': palette.shellGradientTo,
		'--shell-foreground': palette.shellForeground,
		'--shell-muted-foreground': palette.shellMutedForeground,
		'--menu-title-active-foreground': palette.menuTitleActiveForeground,
		'--menu-item-hover-bg': palette.menuItemHoverBg,
		'--menu-item-active-bg': palette.menuItemActiveBg,
		'--menu-item-active-foreground': palette.menuItemActiveForeground,
		'--menu-submenu-hover-bg': palette.menuSubmenuHoverBg,
		'--menu-submenu-active-bg': palette.menuSubmenuActiveBg,
		'--menu-submenu-active-foreground': palette.menuSubmenuActiveForeground,
	};
}

export function buttonVariables(colors: ButtonColors): Record<string, string> {
	return {
		'--btn-save-bg': colors.saveBg,
		'--btn-save-hover': colors.saveHover,
		'--btn-activate-bg': colors.activateBg,
		'--btn-activate-hover': colors.activateHover,
		'--btn-back-bg': colors.backBg,
		'--btn-back-hover': colors.backHover,
		'--btn-back-foreground': colors.backForeground,
		'--btn-delete-bg': colors.deleteBg,
		'--btn-delete-hover': colors.deleteHover,
	};
}

function block(selector: string, vars: Record<string, string>) {
	const body = Object.entries(vars)
		.map(([name, value]) => `${name}:${safe(value)}`)
		.join(';');
	return `${selector}{${body}}`;
}

/**
 * CSS do `<style id="branding">`: variáveis no `:root` (claro) e `.dark` (escuro).
 * No `<html>`, alcança também portais (dialogs, dropdowns, drawer).
 */
export function brandingToCss(
	branding: Pick<Branding, 'buttonColors' | 'themeColors'>,
) {
	return [
		block(':root', {
			...paletteVariables(branding.themeColors[ResolvedTheme.LIGHT]),
			...buttonVariables(branding.buttonColors),
		}),
		block(
			`.${ResolvedTheme.DARK}`,
			paletteVariables(branding.themeColors[ResolvedTheme.DARK]),
		),
	].join('');
}
