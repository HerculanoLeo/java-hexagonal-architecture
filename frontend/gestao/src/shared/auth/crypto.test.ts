// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
	decrypt,
	deriveKey,
	encrypt,
	hashSessionToken,
	randomToken,
} from './crypto.server';

const SECRET = 'test-secret-with-at-least-32-characters!';

describe('crypto', () => {
	it('criptografa e descriptografa (AES-256-GCM)', () => {
		const key = deriveKey(SECRET, 'tokens');
		const payload = encrypt('access-token', key);
		expect(payload.startsWith('v1.')).toBe(true);
		expect(payload).not.toContain('access-token');
		expect(decrypt(payload, key)).toBe('access-token');
	});

	it('IV aleatório: mesmo texto gera payloads diferentes', () => {
		const key = deriveKey(SECRET, 'tokens');
		expect(encrypt('x', key)).not.toBe(encrypt('x', key));
	});

	it('rejeita payload adulterado, de outra chave ou malformado', () => {
		const key = deriveKey(SECRET, 'tokens');
		const other = deriveKey(SECRET, 'outro-proposito');
		const payload = encrypt('segredo', key);
		const [v, iv, tag, data] = payload.split('.');
		const tampered = [v, iv, tag, `${data.slice(0, -2)}AA`].join('.');

		expect(decrypt(payload, other)).toBeUndefined();
		expect(decrypt(tampered, key)).toBeUndefined();
		expect(decrypt('v2.a.b.c', key)).toBeUndefined();
		expect(decrypt('lixo', key)).toBeUndefined();
	});

	it('hash do token da sessão é determinístico e não revela o token', () => {
		const token = randomToken();
		expect(token).toMatch(/^[\w-]{43}$/);
		expect(hashSessionToken(token)).toBe(hashSessionToken(token));
		expect(hashSessionToken(token)).not.toBe(token);
	});
});
