import { queryOptions } from '@tanstack/react-query';

import { getPlatformSettings } from './platform-settings.functions';

export const platformSettingsKeys = {
	all: ['platform-settings'] as const,
};

export const platformSettingsQueryOptions = () =>
	queryOptions({
		queryKey: platformSettingsKeys.all,
		queryFn: () => getPlatformSettings(),
	});
