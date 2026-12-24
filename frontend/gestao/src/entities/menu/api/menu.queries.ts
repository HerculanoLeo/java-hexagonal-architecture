import { queryOptions } from '@tanstack/react-query';

import { getNavigation } from './menu.functions';

export const navigationQueryOptions = () =>
	queryOptions({
		queryKey: ['navigation'],
		queryFn: () => getNavigation(),
		staleTime: 5 * 60_000,
	});
