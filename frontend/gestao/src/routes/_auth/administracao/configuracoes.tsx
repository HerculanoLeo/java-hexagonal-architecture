import { createFileRoute } from '@tanstack/react-router';

import { platformSettingsQueryOptions } from '@/entities/platform-settings';
import { ConfiguracoesPage } from '@/pages/configuracoes';
import { SISTEMAS, requireRoles } from '@/shared/auth';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/administracao/configuracoes')({
	beforeLoad: requireRoles(SISTEMAS.CONFIGURACAO),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(platformSettingsQueryOptions()),
	head: pageHead('Configurações'),
	component: ConfiguracoesPage,
});
