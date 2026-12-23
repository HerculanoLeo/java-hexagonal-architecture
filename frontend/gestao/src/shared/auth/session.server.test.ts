// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	cookie: undefined as string | undefined,
	authSession: {
		findUnique: vi.fn(),
		findMany: vi.fn(),
		update: vi.fn(),
		deleteMany: vi.fn(),
	},
	refreshTokenGrant: vi.fn(),
	backendFetch: vi.fn(),
	logger: {
		info: vi.fn(),
		debug: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
	},
	logStep: vi.fn(),
}));

vi.mock('@/shared/api/backend-client.server', () => ({
	backendFetch: mocks.backendFetch,
}));

vi.mock('@/shared/lib/logger.server', () => ({
	getLogger: () => mocks.logger,
	logStep: mocks.logStep,
}));

vi.mock('@tanstack/react-start/server', () => ({
	getCookie: () => mocks.cookie,
	setCookie: vi.fn(),
	deleteCookie: vi.fn(),
	getRequestHeader: vi.fn(),
	getRequestIP: vi.fn(),
}));

vi.mock('@/shared/db/prisma.server', () => ({
	getPrisma: () => ({ authSession: mocks.authSession }),
}));

vi.mock('@/shared/config/env.server', () => ({
	getServerEnv: () => ({
		SESSION_SECRET: 'test-secret',
		OIDC_ROLES_CLAIMS: 'resource_access.starter.roles',
	}),
	getSessionCookieName: () => 'gestao_session',
	isProduction: () => false,
}));

vi.mock('./crypto.server', () => ({
	decrypt: (value: string) => value,
	deriveKey: () => 'key',
	encrypt: (value: string) => value,
	hashSessionToken: (value: string) => value,
	randomToken: () => 'random',
}));

vi.mock('./oidc.server', () => ({
	client: { refreshTokenGrant: mocks.refreshTokenGrant },
	getOidcConfig: vi.fn(),
}));

const NOW = new Date('2026-12-23T12:00:00Z').getTime();
const HOUR = 3_600_000;

function sessionRow(
	id: string,
	overrides: Partial<{
		subject: string;
		applicationType: string | null;
		accessTokenExpiresAt: Date;
		expiresAt: Date;
	}> = {},
) {
	return {
		id,
		subject: `sub-${id}`,
		name: 'Fulano',
		email: 'fulano@example.com',
		accessToken: `access-${id}`,
		refreshToken: `refresh-${id}`,
		idToken: null,
		applicationType: 'ST',
		accessTokenExpiresAt: new Date(Date.now() + HOUR),
		expiresAt: new Date(Date.now() + 8 * HOUR),
		lastSeenAt: new Date(Date.now()),
		...overrides,
	};
}

async function loadModule() {
	return import('./session.server');
}

async function sessionFor(id: string) {
	const { getCurrentSession } = await loadModule();
	mocks.cookie = id;
	return getCurrentSession();
}

beforeEach(() => {
	vi.resetModules();
	vi.useFakeTimers();
	vi.setSystemTime(NOW);
	mocks.cookie = undefined;
	mocks.authSession.findUnique.mockImplementation(
		({ where }: { where: { id: string } }) =>
			Promise.resolve(sessionRow(where.id)),
	);
	mocks.authSession.findMany.mockResolvedValue([]);
	mocks.authSession.update.mockResolvedValue({});
	mocks.authSession.deleteMany.mockResolvedValue({ count: 0 });
	mocks.backendFetch.mockReset();
	mocks.refreshTokenGrant.mockReset();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('cache de sessão', () => {
	it('serve a segunda leitura do cache', async () => {
		const first = await sessionFor('s1');
		const second = await sessionFor('s1');

		expect(first?.accessToken).toBe('access-s1');
		expect(second).toBe(first);
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(1);
	});

	it('expira a entrada após o TTL de 5 s', async () => {
		await sessionFor('s1');
		vi.advanceTimersByTime(4_999);
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(2);
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(2);
	});

	it('limita o TTL para não ultrapassar a janela de refresh do token', async () => {
		mocks.authSession.findUnique.mockImplementation(
			({ where }: { where: { id: string } }) =>
				Promise.resolve(
					sessionRow(where.id, {
						accessTokenExpiresAt: new Date(Date.now() + 32_000),
					}),
				),
		);

		await sessionFor('s1');
		vi.advanceTimersByTime(1_999);
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(2);
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(2);
	});

	it('compartilha um único load entre cache misses concorrentes', async () => {
		const { getCurrentSession } = await loadModule();
		mocks.cookie = 's1';

		const results = await Promise.all(
			Array.from({ length: 5 }, () => getCurrentSession()),
		);

		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(1);
		expect(new Set(results).size).toBe(1);
		expect(results[0]?.viewer.subject).toBe('sub-s1');
	});

	it('não cacheia sessão inexistente ou expirada', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(null);
		expect(await sessionFor('s1')).toBeNull();

		mocks.authSession.findUnique.mockResolvedValueOnce(
			sessionRow('s1', { expiresAt: new Date(Date.now() - 1) }),
		);
		expect(await sessionFor('s1')).toBeNull();

		expect(await sessionFor('s1')).not.toBeNull();
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(3);
	});

	it('invalida por sessionId', async () => {
		const { invalidateSessionCache, destroySessionById } = await loadModule();

		await sessionFor('s1');
		invalidateSessionCache('s1');
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(2);

		await destroySessionById('s1');
		expect(mocks.authSession.deleteMany).toHaveBeenCalledWith({
			where: { id: 's1' },
		});
		await sessionFor('s1');
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(3);
	});

	it('invalida todas as sessões de um subject', async () => {
		const { destroySessionsBySubject } = await loadModule();
		await sessionFor('s1');
		await sessionFor('s2');
		await sessionFor('s3');
		mocks.authSession.findMany.mockResolvedValue([{ id: 's1' }, { id: 's2' }]);

		await destroySessionsBySubject('fulano');
		expect(mocks.authSession.deleteMany).toHaveBeenCalledWith({
			where: { subject: 'fulano' },
		});

		mocks.authSession.findUnique.mockClear();
		await sessionFor('s1');
		await sessionFor('s2');
		await sessionFor('s3');
		expect(mocks.authSession.findUnique.mock.calls).toEqual([
			[{ where: { id: 's1' } }],
			[{ where: { id: 's2' } }],
		]);
	});

	it('descarta a entrada menos usada ao passar de 5.000 entradas', async () => {
		const { getCurrentSession } = await loadModule();
		for (let i = 0; i <= 5_000; i++) {
			mocks.cookie = `s${i}`;
			await getCurrentSession();
		}
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(5_001);

		mocks.cookie = 's5000';
		await getCurrentSession();
		mocks.cookie = 's1';
		await getCurrentSession();
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(5_001);

		mocks.cookie = 's0';
		await getCurrentSession();
		expect(mocks.authSession.findUnique).toHaveBeenCalledTimes(5_002);
	});
});

describe('tipo de acesso da sessão', () => {
	function jwt(payload: object) {
		const encode = (value: object) =>
			Buffer.from(JSON.stringify(value)).toString('base64url');
		return `${encode({ alg: 'none' })}.${encode(payload)}.sig`;
	}

	function expiringRow(id: string) {
		return sessionRow(id, {
			applicationType: 'ST',
			accessTokenExpiresAt: new Date(Date.now() + 1_000),
		});
	}

	it('lê o tipo persistido na sessão sem consultar o backend', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(
			sessionRow('s1', { applicationType: 'CL' }),
		);

		const session = await sessionFor('s1');

		expect(session?.viewer.applicationType).toBe('CL');
		expect(mocks.backendFetch).not.toHaveBeenCalled();
	});

	it('tipo ausente ou inválido na coluna vira null', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(
			sessionRow('s1', { applicationType: 'XX' }),
		);
		expect((await sessionFor('s1'))?.viewer.applicationType).toBeNull();
	});

	it('no refresh consulta /auth/me e persiste o tipo', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(expiringRow('s1'));
		const accessToken = jwt({
			resource_access: {
				starter: { roles: ['usuarios'] },
				outro: { roles: ['grupos'] },
			},
			realm_access: { roles: ['grupos'] },
		});
		mocks.refreshTokenGrant.mockResolvedValueOnce({
			access_token: accessToken,
			expires_in: 300,
		});
		mocks.backendFetch.mockResolvedValueOnce({ tipo: 'CL' });

		const session = await sessionFor('s1');

		expect(mocks.backendFetch).toHaveBeenCalledWith(accessToken, '/auth/me');
		expect(mocks.authSession.update).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { id: 's1' },
				data: expect.objectContaining({ applicationType: 'CL' }),
			}),
		);
		expect(session?.viewer.applicationType).toBe('CL');
		expect(session?.viewer.roles).toEqual(['usuarios']);
	});

	it('falha em /auth/me no refresh persiste null sem derrubar a sessão', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(expiringRow('s1'));
		mocks.refreshTokenGrant.mockResolvedValueOnce({
			access_token: jwt({}),
			expires_in: 300,
		});
		mocks.backendFetch.mockRejectedValueOnce(new Error('indisponível'));

		const session = await sessionFor('s1');

		expect(session?.viewer.applicationType).toBeNull();
		expect(mocks.authSession.update).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({ applicationType: null }),
			}),
		);
		expect(mocks.logger.warn).toHaveBeenCalledWith(
			{ err: expect.any(Error) },
			expect.stringMatching(/^auth tipoAcesso\.obter .*resultado=falha/),
		);
	});

	it('logs de etapa nunca carregam tokens', async () => {
		mocks.authSession.findUnique.mockResolvedValueOnce(expiringRow('s1'));
		mocks.refreshTokenGrant.mockResolvedValueOnce({
			access_token: jwt({ preferred_username: 'fulano' }),
			expires_in: 300,
		});
		mocks.backendFetch.mockResolvedValueOnce({ tipo: 'CL' });

		await sessionFor('s1');

		const open = (value: string | null | undefined) => value ?? '-';
		const messages = mocks.logStep.mock.calls.map((args) =>
			(args[0] as (show: typeof open) => string)(open),
		);
		expect(messages).toEqual([
			'auth session.refresh sessionId=s1 inicio',
			'auth session.refresh sessionId=s1 tipo=CL resultado=ok',
		]);
		expect(messages.join(' ')).not.toMatch(/access-|refresh-|token=/);
	});
});
