import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ApiHttpError } from './api-error';
import { sentinelValidator } from './validation';

const schema = z.object({
	nome: z.string().min(1, 'nome é obrigatório').min(2, 'curto'),
	endereco: z.object({ cep: z.string().length(8, 'cep inválido') }),
});

describe('sentinelValidator', () => {
	it('retorna o valor parseado quando válido', () => {
		const value = { nome: 'Ana', endereco: { cep: '01001000' } };
		expect(sentinelValidator(schema)(value)).toEqual(value);
	});

	it('lança ApiHttpError 400 no formato SentinelFlow, agrupado por campo', () => {
		try {
			sentinelValidator(schema)({ nome: '', endereco: { cep: '1' } });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(ApiHttpError);
			const apiError = error as ApiHttpError;
			expect(apiError.status).toBe(400);
			expect(apiError.fieldErrors).toEqual([
				{ fieldName: 'nome', messages: ['nome é obrigatório', 'curto'] },
				{ fieldName: 'endereco.cep', messages: ['cep inválido'] },
			]);
		}
	});
});
