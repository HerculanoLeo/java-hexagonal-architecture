import {z} from 'zod';

export interface SessaoAtiva {
	id: string;
	ipAddress: string | null;
	userAgent: string | null;
	createdAt: string;
	expiresAt: string;
	lastSeenAt: string;
}

export interface UsuarioOnline {
	subject: string;
	name: string;
	email: string | null;
	sessionCount: number;
	lastActivityAt: string;
	sessions: Array<SessaoAtiva>;
}

export interface UsuariosOnlineResult {
	usuarios: Array<UsuarioOnline>;
	currentSessionId: string;
	currentSubject: string;
}

export interface MySessionsResult {
	sessions: Array<SessaoAtiva>;
	currentSessionId: string;
}

export interface SessionRow {
	id: string;
	subject: string;
	name: string;
	email: string | null;
	ipAddress: string | null;
	userAgent: string | null;
	createdAt: Date;
	expiresAt: Date;
	lastSeenAt: Date;
}

/** Agrupa sessões por `subject`; usuários e sessões ordenados pela última atividade (desc). */
export function groupSessionsBySubject(
	rows: ReadonlyArray<SessionRow>,
): Array<UsuarioOnline> {
	const groups = new Map<string, Array<SessionRow>>();
	for (const row of rows) {
		const list = groups.get(row.subject) ?? [];
		list.push(row);
		groups.set(row.subject, list);
	}

	return [...groups.values()]
		.map((sessions) => {
			const sorted = [...sessions].sort(
				(a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime(),
			);
			const latest = sorted[0];
			return {
				subject: latest.subject,
				name: latest.name,
				email: latest.email,
				sessionCount: sorted.length,
				lastActivityAt: latest.lastSeenAt.toISOString(),
				sessions: sorted.map((session) => ({
					id: session.id,
					ipAddress: session.ipAddress,
					userAgent: session.userAgent,
					createdAt: session.createdAt.toISOString(),
					expiresAt: session.expiresAt.toISOString(),
					lastSeenAt: session.lastSeenAt.toISOString(),
				})),
			};
		})
		.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
}

export const revokeSessionSchema = z.object({ id: z.string().min(1) });
export const revokeSubjectSchema = z.object({ subject: z.string().min(1) });
