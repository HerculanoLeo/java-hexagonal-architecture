import { createServerFn } from '@tanstack/react-start';

import { ROLES, roleMiddleware } from '@/shared/auth';
import { sentinelValidator } from '@/shared/api/validation';
import { getLogger } from '@/shared/lib/logger.server';

import { platformSettingsSchema, toBranding } from '../model/platform-settings';
import type { Branding, PlatformSettings } from '../model/platform-settings';
import {
	defaultPlatformSettings,
	loadPlatformSettings,
	savePlatformSettings,
} from './platform-settings.server';

/** Público (layout e login): só o subconjunto de branding. Banco indisponível → defaults (login continua acessível). */
export const getBranding = createServerFn({ method: 'GET' }).handler(
	async (): Promise<Branding> => {
		try {
			return toBranding(await loadPlatformSettings());
		} catch (error) {
			getLogger().warn(
				{ err: error },
				'branding carregar resultado=falha fallback=defaults',
			);
			return toBranding(defaultPlatformSettings());
		}
	},
);

export const getPlatformSettings = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(ROLES.CONFIGURACAO)])
	.handler((): Promise<PlatformSettings> => loadPlatformSettings());

export const updatePlatformSettings = createServerFn({ method: 'POST' })
	.middleware([roleMiddleware(ROLES.CONFIGURACAO)])
	.validator(sentinelValidator(platformSettingsSchema))
	.handler(({ data }): Promise<PlatformSettings> => savePlatformSettings(data));
