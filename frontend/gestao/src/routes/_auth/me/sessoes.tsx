import {createFileRoute} from '@tanstack/react-router';

import {mySessionsQueryOptions} from '@/entities/session';
import {MinhasSessoesPage} from '@/pages/me';
import {pageHead} from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/me/sessoes')({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(mySessionsQueryOptions()),
	head: pageHead('Minhas Sessões'),
	component: MinhasSessoesPage,
});
