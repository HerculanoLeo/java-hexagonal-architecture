import { createFileRoute } from '@tanstack/react-router';

import { gruposQueryOptions } from '@/entities/grupo';
import { usuarioQueryOptions } from '@/entities/usuario';
import { UsuarioEditarPage } from '@/pages/usuarios';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute(
	'/_auth/administracao/acesso/usuarios/$usuarioId',
)({
	loader: ({ context, params }) =>
		Promise.all([
			context.queryClient.ensureQueryData(
				usuarioQueryOptions(params.usuarioId),
			),
			context.queryClient.ensureQueryData(gruposQueryOptions()),
		]),
	head: pageHead('Editar Usuário'),
	component: UsuarioEditarPage,
});
