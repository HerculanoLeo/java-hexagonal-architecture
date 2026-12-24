import { createFileRoute } from '@tanstack/react-router';

import { TrocarSenhaPage } from '@/pages/me';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/me/senha')({
	head: pageHead('Trocar Senha'),
	component: TrocarSenhaPage,
});
