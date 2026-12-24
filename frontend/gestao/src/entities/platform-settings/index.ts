export {
	DEFAULT_BUTTON_COLORS,
	DEFAULT_PLATFORM_SETTINGS,
	DEFAULT_THEME_COLORS,
	LOGIN_MODE_LABEL,
	LoginMode,
	LOGO_SOURCE_LABEL,
	LogoSource,
	MENU_LAYOUT_LABEL,
	MenuLayout,
	PLATFORM_SETTINGS_ID,
	STATIC_LOGO_SRC,
	hexColorSchema,
	platformSettingsSchema,
	resolveLogoSrc,
	toBranding,
} from './model/platform-settings';
export type {
	Branding,
	ButtonColors,
	PlatformSettings,
	PlatformSettingsInput,
	PlatformSettingsValues,
	ThemeColors,
	ThemePalette,
} from './model/platform-settings';
export { BrandingProvider, useBranding } from './model/branding-context';
export {
	brandingToCss,
	paletteVariables,
	buttonVariables,
} from './lib/branding-css';
export {
	getBranding,
	getPlatformSettings,
	updatePlatformSettings,
} from './api/platform-settings.functions';
export {
	platformSettingsKeys,
	platformSettingsQueryOptions,
} from './api/platform-settings.queries';
