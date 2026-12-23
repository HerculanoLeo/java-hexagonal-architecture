import { createFileRoute } from '@tanstack/react-router';

import { usuariosOnlineQueryOptions } from '@/entities/session';
import { UsuariosOnlinePage } from '@/pages/seguranca';
import { ROLES, requireRoles } from '@/shared/auth';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute(
	'/_auth/administracao/seguranca/usuarios-online',
)({
	beforeLoad: requireRoles(ROLES.SEGURANCA_USUARIOS_ONLINE),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(usuariosOnlineQueryOptions()),
	head: pageHead('Usuários Online'),
	component: UsuariosOnlinePage,
});
