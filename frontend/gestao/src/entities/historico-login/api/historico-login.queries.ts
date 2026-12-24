import { queryOptions } from '@tanstack/react-query';

import type { HistoricoLoginFilter } from '../model/historico-login';
import { listHistoricoLogins } from './historico-login.functions';

export const historicoLoginKeys = {
	all: ['historico-login'] as const,
	list: (filter: HistoricoLoginFilter) =>
		[...historicoLoginKeys.all, 'list', filter] as const,
};

export const historicoLoginListQueryOptions = (filter: HistoricoLoginFilter) =>
	queryOptions({
		queryKey: historicoLoginKeys.list(filter),
		queryFn: () => listHistoricoLogins({ data: filter }),
	});
