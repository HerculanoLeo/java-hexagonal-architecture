import { createServerFn } from '@tanstack/react-start';
import { getCookie } from '@tanstack/react-start/server';

import { getBranding } from '@/entities/platform-settings';
import { getServerEnv } from '@/shared/config/env.server';
import { THEME_COOKIE, parseThemePreference } from '@/shared/lib/theme';

/** Dados do documento (público): tema do cookie, branding e versão. */
export const getRootData = createServerFn({ method: 'GET' }).handler(
	async () => ({
		theme: parseThemePreference(getCookie(THEME_COOKIE)),
		branding: await getBranding(),
		version: getServerEnv().VERSION,
		timeZone: getServerEnv().APP_TIME_ZONE,
	}),
);
