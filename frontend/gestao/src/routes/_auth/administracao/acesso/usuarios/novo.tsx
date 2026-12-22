import { createFileRoute } from '@tanstack/react-router';

import { gruposQueryOptions } from '@/entities/grupo';
import { UsuarioNovoPage } from '@/pages/usuarios';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute(
	'/_auth/administracao/acesso/usuarios/novo',
)({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(gruposQueryOptions()),
	head: pageHead('Novo Usuário'),
	component: UsuarioNovoPage,
});
