import { getRequestHeader, getRequestIP } from '@tanstack/react-start/server';

import { backendFetch } from '@/shared/api/backend-client.server';
import type { Viewer } from '@/shared/auth';
import { maskIdentifier } from '@/shared/lib/log-mask.server';
import { getLogger, logStep } from '@/shared/lib/logger.server';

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
		logStep(
			(show) =>
				`historicoLogin registrar sessionId=${show(viewer.sessionId)} resultado=ok`,
		);
	} catch (error) {
		getLogger().warn(
			{ err: error },
			`historicoLogin registrar sessionId=${maskIdentifier(viewer.sessionId)} resultado=falha`,
		);
	}
}
