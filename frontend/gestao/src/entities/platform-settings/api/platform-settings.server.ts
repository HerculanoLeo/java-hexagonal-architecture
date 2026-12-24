import {getPrisma} from '@/shared/db/prisma.server';

import type {PlatformSettings, PlatformSettingsValues,} from '../model/platform-settings';
import {
    DEFAULT_PLATFORM_SETTINGS,
    LogoSource,
    parseButtonColors,
    parseThemeColors,
    PLATFORM_SETTINGS_ID,
    resolveLogoSrc,
} from '../model/platform-settings';

/** Cache por processo; TTL curto mantém réplicas coerentes após um save em outra instância. */
const CACHE_TTL_MS = 60_000;
let cache: PlatformSettings | undefined;
let cachedAt = 0;

type SettingsRow = Awaited<
	ReturnType<ReturnType<typeof getPrisma>['platformSettings']['findUnique']>
>;

function fromRow(row: NonNullable<SettingsRow>): PlatformSettings {
	const logoUrl = row.logoUrl ?? '';
	return {
		projectName: row.projectName,
		appTitle: row.appTitle,
		menuLayout: row.menuLayout,
		loginMode: row.loginMode,
		logoSource: row.logoSource,
		logoUrl,
		buttonColors: parseButtonColors(row.buttonColors),
		themeColors: parseThemeColors(row.themeColors),
		logoSrc: resolveLogoSrc({ logoSource: row.logoSource, logoUrl }),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function defaultPlatformSettings(): PlatformSettings {
	return {
		...DEFAULT_PLATFORM_SETTINGS,
		logoSrc: resolveLogoSrc(DEFAULT_PLATFORM_SETTINGS),
		updatedAt: new Date(0).toISOString(),
	};
}

/** Leitura sem escrita: ausência de registro usa os defaults (o seed cria a linha). */
export async function loadPlatformSettings(): Promise<PlatformSettings> {
	if (cache && Date.now() - cachedAt < CACHE_TTL_MS) return cache;
	const row = await getPrisma().platformSettings.findUnique({
		where: { id: PLATFORM_SETTINGS_ID },
	});
	cache = row ? fromRow(row) : defaultPlatformSettings();
	cachedAt = Date.now();
	return cache;
}

export async function savePlatformSettings(
	values: PlatformSettingsValues,
): Promise<PlatformSettings> {
	const data = {
		projectName: values.projectName,
		appTitle: values.appTitle,
		menuLayout: values.menuLayout,
		loginMode: values.loginMode,
		logoSource: values.logoSource,
		logoUrl: values.logoSource === LogoSource.EXTERNAL ? values.logoUrl : null,
		buttonColors: values.buttonColors,
		themeColors: values.themeColors,
	};
	const row = await getPrisma().platformSettings.upsert({
		where: { id: PLATFORM_SETTINGS_ID },
		create: { id: PLATFORM_SETTINGS_ID, ...data },
		update: data,
	});
	cache = fromRow(row);
	cachedAt = Date.now();
	return cache;
}

export function clearPlatformSettingsCache() {
	cache = undefined;
}
