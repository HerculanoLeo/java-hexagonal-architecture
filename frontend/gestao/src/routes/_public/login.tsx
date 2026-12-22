import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { LoginPage } from '@/pages/auth';
import { sanitizeRedirect } from '@/shared/auth';
import { pageHead } from '@/shared/lib/head';

const loginSearchSchema = z.object({
	redirect: z
		.string()
		.optional()
		.transform((value) => {
			const safe = sanitizeRedirect(value, '');
			return safe && safe !== '/' ? safe : undefined;
		})
		.catch(undefined),
	error: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/_public/login')({
	validateSearch: loginSearchSchema,
	head: pageHead('Login'),
	component: LoginRoute,
});

function LoginRoute() {
	const { redirect, error } = Route.useSearch();
	return <LoginPage redirect={redirect} error={error} />;
}
