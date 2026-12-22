import { queryOptions } from '@tanstack/react-query';

import { listRoles } from './role.functions';

export const roleKeys = {
	all: ['roles'] as const,
};

export const rolesQueryOptions = () =>
	queryOptions({
		queryKey: roleKeys.all,
		queryFn: () => listRoles(),
		staleTime: 5 * 60_000,
	});
