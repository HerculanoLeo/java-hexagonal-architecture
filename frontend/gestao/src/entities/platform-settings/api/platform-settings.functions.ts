import { createServerFn } from '@tanstack/react-start';

import { SISTEMAS, roleMiddleware } from '@/shared/auth';
import { sentinelValidator } from '@/shared/api/validation';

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
			console.error(
				'[branding] falha ao ler PlatformSettings; usando defaults',
				error,
			);
			return toBranding(defaultPlatformSettings());
		}
	},
);

export const getPlatformSettings = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(SISTEMAS.CONFIGURACAO)])
	.handler((): Promise<PlatformSettings> => loadPlatformSettings());

export const updatePlatformSettings = createServerFn({ method: 'POST' })
	.middleware([roleMiddleware(SISTEMAS.CONFIGURACAO)])
	.validator(sentinelValidator(platformSettingsSchema))
	.handler(({ data }): Promise<PlatformSettings> => savePlatformSettings(data));
