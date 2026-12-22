import { describe, expect, it } from 'vitest';

import { sanitizeRedirect } from './redirect';

describe('sanitizeRedirect', () => {
	it.each([
		[
			'/administracao/acesso/usuarios?page=2#topo',
			'/administracao/acesso/usuarios?page=2#topo',
		],
		['  /me  ', '/me'],
		['/a/../b', '/b'],
	])('aceita caminho relativo %s', (input, expected) => {
		expect(sanitizeRedirect(input)).toBe(expected);
	});

	it.each([
		'https://evil.com',
		'//evil.com',
		'/\\evil.com',
		'javascript:alert(1)',
		'me',
		'/foo\nbar',
		'/api/auth/logout',
		42,
		undefined,
	])('rejeita %s', (input) => {
		expect(sanitizeRedirect(input)).toBe('/');
	});

	it('usa o fallback informado', () => {
		expect(sanitizeRedirect('//x', '/me')).toBe('/me');
	});
});
