// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

import { runWithLogContext } from '@/shared/lib/log-context.server';

import { ApiHttpError } from './api-error';
import {
	backendFetch,
	buildBackendUrl,
	correlationHeaders,
} from './backend-client.server';

const mocks = vi.hoisted(() => ({
	logger: { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() },
	logStep: vi.fn(),
}));

vi.mock('@/shared/config/env.server', () => ({
	getServerEnv: () => ({ BACKEND_URL: 'http://api/v1' }),
}));

vi.mock('@/shared/lib/logger.server', () => ({
	getLogger: () => mocks.logger,
	logStep: mocks.logStep,
}));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('buildBackendUrl', () => {
	it('junta base e path sem barras duplicadas', () => {
		expect(
			buildBackendUrl('http://api/v1/', '/sistema/usuario').toString(),
		).toBe('http://api/v1/sistema/usuario');
	});

	it('ignora vazios, repete arrays, serializa datas e faz trim', () => {
		const url = buildBackendUrl('http://api', 'x', {
			nome: '  Ana ',
			email: '',
			status: undefined,
			grupo: null,
			roles: ['a', 'b'],
			de: new Date('2026-01-02T03:04:05.000Z'),
			ativo: false,
		});
		expect(url.searchParams.get('nome')).toBe('Ana');
		expect(url.searchParams.has('email')).toBe(false);
		expect(url.searchParams.has('status')).toBe(false);
		expect(url.searchParams.has('grupo')).toBe(false);
		expect(url.searchParams.getAll('roles')).toEqual(['a', 'b']);
		expect(url.searchParams.get('de')).toBe('2026-01-02T03:04:05.000Z');
		expect(url.searchParams.get('ativo')).toBe('false');
	});
});

describe('correlação BFF → backend', () => {
	it('sem request em curso não inventa X-Request-Id', () => {
		expect(correlationHeaders()).toEqual({});
	});

	it('envia X-Request-Id do request e loga sem token nem PII aberta no INFO', async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(Response.json({ ok: true })),
		);
		vi.stubGlobal('fetch', fetchMock);

		await runWithLogContext({ uid: 'req-123' }, () =>
			backendFetch('secret-access-token', '/sistema/usuario/0195f3a2abcd'),
		);

		const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
		expect(headers.get('X-Request-Id')).toBe('req-123');
		expect(headers.get('Authorization')).toBe('Bearer secret-access-token');

		const [build] = mocks.logStep.mock.calls[0] as [
			(show: (v: string) => string) => string,
		];
		const masked = build((v) => `<${v.length}>`);
		expect(masked).toMatch(
			/^backend GET path=\/sistema\/usuario\/<12> status=200 duracaoMs=\d+$/,
		);
		expect(masked).not.toContain('secret-access-token');
	});

	it('backend fora do ar vira 503 e warn com err', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.reject(new TypeError('fetch failed'))),
		);

		await expect(backendFetch('t', '/auth/me')).rejects.toMatchObject({
			status: 503,
		});
		expect(mocks.logger.warn).toHaveBeenCalledWith(
			{ err: expect.any(TypeError) },
			expect.stringMatching(
				/^backend GET path=\/auth\/me resultado=indisponivel/,
			),
		);
	});

	it('erro HTTP do backend loga status e uid do backend', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() =>
				Promise.resolve(
					Response.json({ message: 'x', uid: 'b-uid' }, { status: 404 }),
				),
			),
		);

		await expect(backendFetch('t', '/auth/me')).rejects.toBeInstanceOf(
			ApiHttpError,
		);
		expect(mocks.logger.warn).toHaveBeenCalledWith(
			expect.stringMatching(/status=404 backendUid=b-uid/),
		);
	});
});
