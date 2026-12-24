import {createServerFn} from '@tanstack/react-start';

import {backend} from '@/shared/api/backend-client.server';
import {authMiddleware, roleMiddleware, ROLES} from '@/shared/auth';
import {destroyCurrentSession, destroySessionById, destroySessionsBySubject,} from '@/shared/auth/session.server';
import {getPrisma} from '@/shared/db/prisma.server';

import type {MySessionsResult, UsuariosOnlineResult} from '../model/session';
import {groupSessionsBySubject, revokeSessionSchema, revokeSubjectSchema,} from '../model/session';

const onlineRole = roleMiddleware(ROLES.SEGURANCA_USUARIOS_ONLINE);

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

/** Encerra uma sessão específica no IdP (quando há `sid`) e no BFF. */
export const revokeSession = createServerFn({ method: 'POST' })
	.middleware([onlineRole])
	.validator(revokeSessionSchema)
	.handler(async ({ data, context }) => {
		const row = await getPrisma().authSession.findUnique({
			where: { id: data.id },
			select: { keycloakSessionId: true },
		});
		if (row?.keycloakSessionId) {
			await backend(context.accessToken).delete(
				`/seguranca/sessoes/sessao/${encodeURIComponent(row.keycloakSessionId)}`,
			);
		}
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

/** Lista as sessões ativas do próprio usuário autenticado. */
export const listMySessions = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.handler(async ({ context }): Promise<MySessionsResult> => {
		const rows = await getPrisma().authSession.findMany({
			where: {
				subject: context.viewer.subject,
				expiresAt: { gt: new Date() },
			},
			orderBy: { lastSeenAt: 'desc' },
			select: {
				id: true,
				ipAddress: true,
				userAgent: true,
				createdAt: true,
				expiresAt: true,
				lastSeenAt: true,
			},
		});
		return {
			sessions: rows.map((session) => ({
				id: session.id,
				ipAddress: session.ipAddress,
				userAgent: session.userAgent,
				createdAt: session.createdAt.toISOString(),
				expiresAt: session.expiresAt.toISOString(),
				lastSeenAt: session.lastSeenAt.toISOString(),
			})),
			currentSessionId: context.viewer.sessionId,
		};
	});

/** Encerra uma sessão específica do próprio usuário (validando ownership no BFF e no IdP). */
export const revokeMySession = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(revokeSessionSchema)
	.handler(async ({ data, context }) => {
		const row = await getPrisma().authSession.findFirst({
			where: { id: data.id, subject: context.viewer.subject },
			select: { id: true, keycloakSessionId: true },
		});
		if (!row) return { self: false };
		if (row.keycloakSessionId) {
			await backend(context.accessToken).delete(
				`/auth/me/sessoes/${encodeURIComponent(row.keycloakSessionId)}`,
			);
		}
		const self = row.id === context.viewer.sessionId;
		if (self) await destroyCurrentSession();
		else await destroySessionById(row.id);
		return { self };
	});

/** Encerra todas as sessões do próprio usuário no IdP e no BFF. */
export const revokeAllMySessions = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		await backend(context.accessToken).delete('/auth/me/sessoes');
		await destroyCurrentSession();
		await destroySessionsBySubject(context.viewer.subject);
		return { self: true };
	});
