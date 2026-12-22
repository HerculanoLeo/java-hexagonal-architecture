import { createFileRoute } from '@tanstack/react-router';

import { grupoQueryOptions } from '@/entities/grupo';
import { rolesQueryOptions } from '@/entities/role';
import { GrupoEditarPage } from '@/pages/grupos';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute(
	'/_auth/administracao/acesso/grupos/$grupoId',
)({
	loader: ({ context, params }) =>
		Promise.all([
			context.queryClient.ensureQueryData(grupoQueryOptions(params.grupoId)),
			context.queryClient.ensureQueryData(rolesQueryOptions()),
		]),
	head: pageHead('Editar Grupo'),
	component: GrupoEditarPage,
});
