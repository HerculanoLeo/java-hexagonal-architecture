import { createFileRoute } from '@tanstack/react-router';

import {
	grupoSearchSchema,
	gruposQueryOptions,
	toGrupoFilter,
} from '@/entities/grupo';
import { rolesQueryOptions } from '@/entities/role';
import { GruposListPage } from '@/pages/grupos';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/administracao/acesso/grupos/')({
	validateSearch: grupoSearchSchema,
	loaderDeps: ({ search }) => toGrupoFilter(search),
	loader: ({ context, deps }) =>
		Promise.all([
			context.queryClient.ensureQueryData(gruposQueryOptions(deps)),
			context.queryClient.ensureQueryData(rolesQueryOptions()),
		]),
	head: pageHead('Grupos'),
	component: GruposListPage,
});
