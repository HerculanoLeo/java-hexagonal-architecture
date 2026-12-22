import { createFileRoute } from '@tanstack/react-router';

import {
	toUsuarioFilter,
	usuarioSearchSchema,
	usuariosQueryOptions,
} from '@/entities/usuario';
import { UsuariosListPage } from '@/pages/usuarios';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/administracao/acesso/usuarios/')({
	validateSearch: usuarioSearchSchema,
	loaderDeps: ({ search }) => toUsuarioFilter(search),
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(usuariosQueryOptions(deps)),
	head: pageHead('Usuários'),
	component: UsuariosListPage,
});
