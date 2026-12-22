import { createFileRoute } from '@tanstack/react-router';

import {
	historicoLoginListQueryOptions,
	historicoLoginSearchSchema,
	toHistoricoLoginFilter,
} from '@/entities/historico-login';
import { HistoricoLoginsPage } from '@/pages/seguranca';
import { SISTEMAS, requireRoles } from '@/shared/auth';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute(
	'/_auth/administracao/seguranca/historico-logins',
)({
	validateSearch: historicoLoginSearchSchema,
	beforeLoad: requireRoles(SISTEMAS.SEGURANCA_HISTORICO_LOGINS),
	loaderDeps: ({ search }) => toHistoricoLoginFilter(search),
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(historicoLoginListQueryOptions(deps)),
	head: pageHead('Histórico de logins'),
	component: HistoricoLoginsPage,
});
