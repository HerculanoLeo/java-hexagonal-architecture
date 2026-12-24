import {queryOptions} from '@tanstack/react-query';

import {listMySessions, listUsuariosOnline} from './session.functions';

export const sessionKeys = {
	all: ['sessions'] as const,
	online: () => [...sessionKeys.all, 'online'] as const,
	mine: () => [...sessionKeys.all, 'mine'] as const,
};

export const usuariosOnlineQueryOptions = () =>
	queryOptions({
		queryKey: sessionKeys.online(),
		queryFn: () => listUsuariosOnline(),
		refetchInterval: 30_000,
	});

export const mySessionsQueryOptions = () =>
	queryOptions({
		queryKey: sessionKeys.mine(),
		queryFn: () => listMySessions(),
		refetchInterval: 30_000,
	});
