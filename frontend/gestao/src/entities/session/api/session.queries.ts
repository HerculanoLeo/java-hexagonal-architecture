import { queryOptions } from '@tanstack/react-query';

import { listUsuariosOnline } from './session.functions';

export const sessionKeys = {
	all: ['sessions'] as const,
	online: () => [...sessionKeys.all, 'online'] as const,
};

export const usuariosOnlineQueryOptions = () =>
	queryOptions({
		queryKey: sessionKeys.online(),
		queryFn: () => listUsuariosOnline(),
		refetchInterval: 30_000,
	});
