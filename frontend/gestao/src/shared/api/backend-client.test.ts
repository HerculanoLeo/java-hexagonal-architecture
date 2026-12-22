import { describe, expect, it } from 'vitest';

import { buildBackendUrl } from './backend-client.server';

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
