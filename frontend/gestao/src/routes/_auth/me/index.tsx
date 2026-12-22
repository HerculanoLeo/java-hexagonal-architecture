import { createFileRoute } from '@tanstack/react-router';

import { MeuPerfilPage } from '@/pages/me';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/me/')({
	head: pageHead('Meu Perfil'),
	component: MeuPerfilPage,
});
