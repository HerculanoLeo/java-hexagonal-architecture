import { describe, expect, it } from 'vitest';

import { TipoAcesso } from '@/shared/auth/tipo-acesso';

import {
	HistoricoLoginSortKey,
	historicoLoginSearchSchema,
	parseTipoLoginFiltro,
	tipoLoginLabel,
	toHistoricoLoginFilter,
} from './historico-login';

describe('historico-login', () => {
	it('rótulos de tipo aceitam código curto e enum do backend', () => {
		expect(tipoLoginLabel(TipoAcesso.SISTEMA)).toBe('Sistema');
		expect(tipoLoginLabel('USUARIO_SISTEMA')).toBe('Sistema');
		expect(tipoLoginLabel('CLIENTE_SISTEMA')).toBe('Cliente');
		expect(tipoLoginLabel('OUTRO')).toBe('OUTRO');
	});

	it('filtro de tipo aceita só sistema/cliente', () => {
		expect(parseTipoLoginFiltro(TipoAcesso.CLIENTE)).toBe(TipoAcesso.CLIENTE);
		expect(parseTipoLoginFiltro(TipoAcesso.ANONIMO)).toBeUndefined();
		expect(parseTipoLoginFiltro('todos')).toBeUndefined();
	});

	it('search: datas só no formato yyyy-MM-dd; filtro sem paginação/ordenação', () => {
		const search = historicoLoginSearchSchema.parse({
			de: '2026-01-01',
			ate: '01/02/2026',
			tipo: TipoAcesso.CLIENTE,
			page: '2',
			sort: HistoricoLoginSortKey.NOME,
		});
		expect(search).toMatchObject({
			de: '2026-01-01',
			ate: undefined,
			tipo: TipoAcesso.CLIENTE,
			page: 2,
			sort: HistoricoLoginSortKey.NOME,
		});
		expect(toHistoricoLoginFilter(search)).toEqual({
			de: '2026-01-01',
			ate: undefined,
			email: undefined,
			tipo: TipoAcesso.CLIENTE,
			relacionadoId: undefined,
		});
	});
});
