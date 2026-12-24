import type {PropsWithChildren} from 'react';
import {createContext, useContext} from 'react';

import type {Branding} from './platform-settings';
import {DEFAULT_PLATFORM_SETTINGS, resolveLogoSrc} from './platform-settings';

const fallback: Branding = {
	projectName: DEFAULT_PLATFORM_SETTINGS.projectName,
	appTitle: DEFAULT_PLATFORM_SETTINGS.appTitle,
	menuLayout: DEFAULT_PLATFORM_SETTINGS.menuLayout,
	loginMode: DEFAULT_PLATFORM_SETTINGS.loginMode,
	logoSrc: resolveLogoSrc(DEFAULT_PLATFORM_SETTINGS),
	buttonColors: DEFAULT_PLATFORM_SETTINGS.buttonColors,
	themeColors: DEFAULT_PLATFORM_SETTINGS.themeColors,
};

const BrandingContext = createContext<Branding>(fallback);

export function BrandingProvider({
	branding,
	children,
}: PropsWithChildren<{ branding: Branding }>) {
	return <BrandingContext value={branding}>{children}</BrandingContext>;
}

export function useBranding() {
	return useContext(BrandingContext);
}
