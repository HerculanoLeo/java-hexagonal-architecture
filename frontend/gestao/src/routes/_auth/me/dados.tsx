import { createFileRoute } from '@tanstack/react-router';

import { viewerProfileQueryOptions } from '@/entities/viewer';
import { MeusDadosPage } from '@/pages/me';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/me/dados')({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(viewerProfileQueryOptions()),
	head: pageHead('Meus Dados'),
	component: MeusDadosPage,
});
