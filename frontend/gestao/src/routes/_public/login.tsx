import {createFileRoute, redirect} from '@tanstack/react-router';
import {z} from 'zod';

import {getBranding, LoginMode} from '@/entities/platform-settings';
import {LoginPage} from '@/pages/auth';
import {sanitizeRedirect} from '@/shared/auth';
import {pageHead} from '@/shared/lib/head';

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
	beforeLoad: async ({ search }) => {
		if (search.error) return;
		const branding = await getBranding();
		if (branding.loginMode === LoginMode.DIRECT) {
			const href = `/api/auth/login${search.redirect ? `?redirect=${encodeURIComponent(search.redirect)}` : ''}`;
			throw redirect({ href, reloadDocument: true });
		}
	},
	head: pageHead('Login'),
	component: LoginRoute,
});

function LoginRoute() {
	const { redirect: _redirect, error } = Route.useSearch();
	return <LoginPage redirect={_redirect} error={error} />;
}
