import { queryOptions } from '@tanstack/react-query';

import type { GrupoFilter } from '../model/grupo';
import { getGrupo, listGrupos } from './grupo.functions';

export const grupoKeys = {
	all: ['grupos'] as const,
	lists: () => [...grupoKeys.all, 'list'] as const,
	list: (filter: GrupoFilter) => [...grupoKeys.lists(), filter] as const,
	detail: (id: string) => [...grupoKeys.all, 'detail', id] as const,
};

export const gruposQueryOptions = (filter: GrupoFilter = {}) =>
	queryOptions({
		queryKey: grupoKeys.list(filter),
		queryFn: () => listGrupos({ data: filter }),
	});

export const grupoQueryOptions = (id: string) =>
	queryOptions({
		queryKey: grupoKeys.detail(id),
		queryFn: () => getGrupo({ data: { id } }),
	});
