import { describe, expect, it } from 'vitest';

import { ApiHttpError, isApiStatus, parseApiErrorPayload } from './api-error';

describe('parseApiErrorPayload', () => {
	it('normaliza o corpo SentinelFlow', () => {
		expect(
			parseApiErrorPayload({
				message: 'there are invalid fields',
				uid: 'abc',
				errors: [
					{ fieldName: 'nome', messages: ['nome é obrigatório', 42] },
					{ fieldName: 7, messages: ['ignorado'] },
					null,
				],
			}),
		).toEqual({
			message: 'there are invalid fields',
			uid: 'abc',
			timestamp: undefined,
			title: undefined,
			detail: undefined,
			errors: [{ fieldName: 'nome', messages: ['nome é obrigatório'] }],
		});
	});

	it('retorna objeto vazio para corpo inválido', () => {
		expect(parseApiErrorPayload(undefined)).toEqual({});
		expect(parseApiErrorPayload('erro')).toEqual({});
	});
});

describe('ApiHttpError', () => {
	it('expõe fieldErrors e userMessage (message → detail → title)', () => {
		const error = new ApiHttpError(400, { detail: 'Detalhe', title: 'Título' });
		expect(error.fieldErrors).toEqual([]);
		expect(error.userMessage).toBe('Detalhe');
		expect(error.message).toBe('Detalhe');
		expect(new ApiHttpError(500).message).toBe('HTTP 500');
	});

	it('isApiStatus confere status', () => {
		expect(isApiStatus(new ApiHttpError(404), 404, 204)).toBe(true);
		expect(isApiStatus(new ApiHttpError(500), 404)).toBe(false);
		expect(isApiStatus(new Error('x'), 404)).toBe(false);
	});
});
