import { queryOptions } from '@tanstack/react-query';

import { getViewerProfile } from './viewer.functions';

export const viewerKeys = {
	all: ['viewer'] as const,
	profile: () => [...viewerKeys.all, 'profile'] as const,
};

export const viewerProfileQueryOptions = () =>
	queryOptions({
		queryKey: viewerKeys.profile(),
		queryFn: () => getViewerProfile(),
	});
