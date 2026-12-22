import { getRequestHeader, getRequestIP } from '@tanstack/react-start/server';

import { backendFetch } from '@/shared/api/backend-client.server';
import type { Viewer } from '@/shared/auth';

/**
 * Registra o login bem-sucedido no backend (chamado no callback OIDC).
 * Nunca lança: falha de auditoria não bloqueia o login.
 */
export async function registerLoginHistory(
	accessToken: string,
	viewer: Viewer,
) {
	try {
		await backendFetch<void>(accessToken, '/seguranca/historico-logins', {
			method: 'POST',
			body: {
				ip: getRequestIP({ xForwardedFor: true }) ?? null,
				userAgent: getRequestHeader('user-agent') ?? null,
				sessaoBffId: viewer.sessionId,
				email: viewer.email,
				nome: viewer.name,
			},
		});
	} catch (error) {
		console.warn(
			'[auth] falha ao registrar histórico de login:',
			error instanceof Error ? error.message : error,
		);
	}
}
