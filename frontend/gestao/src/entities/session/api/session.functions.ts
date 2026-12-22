import { createServerFn } from '@tanstack/react-start';

import { backend } from '@/shared/api/backend-client.server';
import { SISTEMAS, roleMiddleware } from '@/shared/auth';
import {
	destroyCurrentSession,
	destroySessionById,
	destroySessionsBySubject,
} from '@/shared/auth/session.server';
import { getPrisma } from '@/shared/db/prisma.server';

import {
	groupSessionsBySubject,
	revokeSessionSchema,
	revokeSubjectSchema,
} from '../model/session';
import type { UsuariosOnlineResult } from '../model/session';

const onlineRole = roleMiddleware(SISTEMAS.SEGURANCA_USUARIOS_ONLINE);

export const listUsuariosOnline = createServerFn({ method: 'GET' })
	.middleware([onlineRole])
	.handler(async ({ context }): Promise<UsuariosOnlineResult> => {
		const rows = await getPrisma().authSession.findMany({
			where: { expiresAt: { gt: new Date() } },
			select: {
				id: true,
				subject: true,
				name: true,
				email: true,
				ipAddress: true,
				userAgent: true,
				createdAt: true,
				expiresAt: true,
				lastSeenAt: true,
			},
		});
		return {
			usuarios: groupSessionsBySubject(rows),
			currentSessionId: context.viewer.sessionId,
			currentSubject: context.viewer.subject,
		};
	});

/** Encerra uma sessão do BFF (imediato). Não afeta outras sessões no IdP. */
export const revokeSession = createServerFn({ method: 'POST' })
	.middleware([onlineRole])
	.validator(revokeSessionSchema)
	.handler(async ({ data, context }) => {
		const self = data.id === context.viewer.sessionId;
		if (self) await destroyCurrentSession();
		else await destroySessionById(data.id);
		return { self };
	});

/** Logout global no IdP + encerra todas as sessões do usuário no BFF. */
export const revokeAllSessions = createServerFn({ method: 'POST' })
	.middleware([onlineRole])
	.validator(revokeSubjectSchema)
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).delete(
			`/seguranca/sessoes/${encodeURIComponent(data.subject)}`,
		);
		const self = data.subject === context.viewer.subject;
		if (self) await destroyCurrentSession();
		await destroySessionsBySubject(data.subject);
		return { self };
	});
