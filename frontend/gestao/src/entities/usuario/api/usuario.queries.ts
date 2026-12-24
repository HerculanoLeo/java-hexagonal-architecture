import { queryOptions } from '@tanstack/react-query';

import type { UsuarioFilter } from '../model/usuario';
import { getUsuario, listUsuarios } from './usuario.functions';

export const usuarioKeys = {
	all: ['usuarios'] as const,
	lists: () => [...usuarioKeys.all, 'list'] as const,
	list: (filter: UsuarioFilter) => [...usuarioKeys.lists(), filter] as const,
	detail: (id: string) => [...usuarioKeys.all, 'detail', id] as const,
};

export const usuariosQueryOptions = (filter: UsuarioFilter = {}) =>
	queryOptions({
		queryKey: usuarioKeys.list(filter),
		queryFn: () => listUsuarios({ data: filter }),
	});

export const usuarioQueryOptions = (id: string) =>
	queryOptions({
		queryKey: usuarioKeys.detail(id),
		queryFn: () => getUsuario({ data: { id } }),
	});
