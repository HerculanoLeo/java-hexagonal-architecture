import { describe, expect, it } from 'vitest';

import { TIPO_ACESSO_LABEL, TipoAcesso, parseTipoAcesso } from './tipo-acesso';

describe('TipoAcesso', () => {
	it('aceita valor curto e nome Java do backend', () => {
		expect(parseTipoAcesso(TipoAcesso.SISTEMA)).toBe(TipoAcesso.SISTEMA);
		expect(parseTipoAcesso('USUARIO_SISTEMA')).toBe(TipoAcesso.SISTEMA);
		expect(parseTipoAcesso('CLIENTE_SISTEMA')).toBe(TipoAcesso.CLIENTE);
		expect(parseTipoAcesso('ANONYMOUS')).toBe(TipoAcesso.ANONIMO);
	});

	it('desconhecido ou vazio → undefined', () => {
		expect(parseTipoAcesso('XX')).toBeUndefined();
		expect(parseTipoAcesso(null)).toBeUndefined();
	});

	it('tem rótulo para todos os valores', () => {
		expect(TIPO_ACESSO_LABEL[TipoAcesso.SISTEMA]).toBe('Sistema');
		expect(TIPO_ACESSO_LABEL[TipoAcesso.CLIENTE]).toBe('Cliente');
	});
});
