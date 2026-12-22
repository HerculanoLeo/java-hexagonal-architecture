import { createFileRoute } from '@tanstack/react-router';

import { RegisterPage } from '@/pages/auth';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_public/register')({
	head: pageHead('Cadastro'),
	component: RegisterPage,
});
