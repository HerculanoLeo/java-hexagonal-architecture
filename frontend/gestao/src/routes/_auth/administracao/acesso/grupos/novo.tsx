import { createFileRoute } from '@tanstack/react-router';

import { rolesQueryOptions } from '@/entities/role';
import { GrupoNovoPage } from '@/pages/grupos';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/administracao/acesso/grupos/novo')(
	{
		loader: ({ context }) =>
			context.queryClient.ensureQueryData(rolesQueryOptions()),
		head: pageHead('Novo Grupo'),
		component: GrupoNovoPage,
	},
);
