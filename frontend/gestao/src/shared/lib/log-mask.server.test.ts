// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { maskIdentifier, maskPath, openIdentifier } from './log-mask.server';

describe('maskIdentifier (espelho de IdentificadorLog.mascarar)', () => {
	it('mantém prefixo de até 3 e sufixo de 2 caracteres', () => {
		expect(maskIdentifier('ABC1D23')).toBe('ABC**23');
		expect(maskIdentifier('9BWZZZ377VT004251')).toBe('9BW************51');
		expect(maskIdentifier('administrador@dummy.comx')).toBe(
			'adm*******************mx',
		);
		expect(maskIdentifier('ABC1D23')).not.toContain('1D');
	});

	it('textos curtos viram só asteriscos; prefixo encolhe para 5 caracteres', () => {
		expect(maskIdentifier('abcd')).toBe('****');
		expect(maskIdentifier('a')).toBe('*');
		expect(maskIdentifier('abcde')).toBe('ab*de');
	});

	it('faz trim e trata blank/null/undefined como "-"', () => {
		expect(maskIdentifier('  ')).toBe('-');
		expect(maskIdentifier('')).toBe('-');
		expect(maskIdentifier(null)).toBe('-');
		expect(maskIdentifier(undefined)).toBe('-');
		expect(maskIdentifier('  ABC1D23 ')).toBe('ABC**23');
	});
});

describe('openIdentifier', () => {
	it('mesmo tratamento de blank, sem máscara', () => {
		expect(openIdentifier(' abc ')).toBe('abc');
		expect(openIdentifier(null)).toBe('-');
		expect(openIdentifier('')).toBe('-');
	});
});

describe('maskPath', () => {
	it('mascara só segmentos com dígitos ou @', () => {
		expect(
			maskPath('/sistema/usuario/0195f3a2-7c1e-7000-8000-00000000abcd'),
		).toBe(`/sistema/usuario/019${'*'.repeat(31)}cd`);
		expect(maskPath('/localizacao/cep/01001000')).toBe(
			'/localizacao/cep/010***00',
		);
		expect(maskPath('/auth/me')).toBe('/auth/me');
	});
});
