import { useSyncExternalStore } from 'react';

import type { ValueOf } from './types';

export const ResolvedTheme = {
	LIGHT: 'light',
	DARK: 'dark',
} as const;
export type ResolvedTheme = ValueOf<typeof ResolvedTheme>;

export const ThemePreference = {
	...ResolvedTheme,
	SYSTEM: 'system',
} as const;
export type ThemePreference = ValueOf<typeof ThemePreference>;

export const THEME_PREFERENCE_LABEL: Record<ThemePreference, string> = {
	[ThemePreference.LIGHT]: 'Claro',
	[ThemePreference.DARK]: 'Escuro',
	[ThemePreference.SYSTEM]: 'Sistema',
};

export const THEME_COOKIE = 'gestao_theme';
export const DEFAULT_THEME: ThemePreference = ThemePreference.SYSTEM;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const DARK_QUERY = '(prefers-color-scheme: dark)';
const DARK_CLASS = ResolvedTheme.DARK;

const themePreferences: ReadonlyArray<unknown> = Object.values(ThemePreference);

export function parseThemePreference(value: unknown): ThemePreference {
	return themePreferences.includes(value)
		? (value as ThemePreference)
		: DEFAULT_THEME;
}

/** Classe aplicada no SSR. `system` é resolvido no cliente por `themeInitScript`. */
export function ssrThemeClass(preference: ThemePreference) {
	return preference === ThemePreference.DARK ? DARK_CLASS : undefined;
}

/** Script inline no <head>: resolve `system` antes da primeira pintura. */
export const themeInitScript = `(function(){try{var d=document.documentElement;if(d.dataset.theme==='${ThemePreference.SYSTEM}'&&matchMedia('${DARK_QUERY}').matches){d.classList.add('${DARK_CLASS}')}}catch(e){}})();`;

function prefersDark() {
	return window.matchMedia(DARK_QUERY).matches;
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
	if (preference === ThemePreference.DARK) return ResolvedTheme.DARK;
	if (
		preference === ThemePreference.SYSTEM &&
		typeof window !== 'undefined' &&
		prefersDark()
	)
		return ResolvedTheme.DARK;
	return ResolvedTheme.LIGHT;
}

function readPreference(): ThemePreference {
	return parseThemePreference(document.documentElement.dataset.theme);
}

function applyToDocument(preference: ThemePreference) {
	const root = document.documentElement;
	root.dataset.theme = preference;
	root.classList.toggle(
		DARK_CLASS,
		resolveTheme(preference) === ResolvedTheme.DARK,
	);
}

/** Persiste (cookie, 1 ano) e aplica imediatamente no <html>. */
export function setThemePreference(preference: ThemePreference) {
	document.cookie = `${THEME_COOKIE}=${preference}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
	applyToDocument(preference);
}

function subscribe(onChange: () => void) {
	const media = window.matchMedia(DARK_QUERY);
	const onMediaChange = () => {
		if (readPreference() === ThemePreference.SYSTEM)
			applyToDocument(ThemePreference.SYSTEM);
	};
	const observer = new MutationObserver(onChange);
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['class', 'data-theme'],
	});
	media.addEventListener('change', onMediaChange);
	return () => {
		observer.disconnect();
		media.removeEventListener('change', onMediaChange);
	};
}

export function useThemePreference(): ThemePreference {
	return useSyncExternalStore(subscribe, readPreference, () => DEFAULT_THEME);
}

export function useResolvedTheme(): ResolvedTheme {
	return useSyncExternalStore(
		subscribe,
		() =>
			document.documentElement.classList.contains(DARK_CLASS)
				? ResolvedTheme.DARK
				: ResolvedTheme.LIGHT,
		(): ResolvedTheme => ResolvedTheme.LIGHT,
	);
}
