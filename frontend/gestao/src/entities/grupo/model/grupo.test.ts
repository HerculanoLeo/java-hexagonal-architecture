import { describe, expect, it } from 'vitest';

import { grupoFormSchema, grupoSchema } from './grupo';

describe('grupo', () => {
	it('exige nome (2+) e ao menos uma permissão', () => {
		const result = grupoFormSchema.safeParse({ nome: ' A ', roles: [] });
		expect(result.success).toBe(false);
		expect(
			result.error?.issues.map((issue) => [
				issue.path.join('.'),
				issue.message,
			]),
		).toEqual([
			['nome', 'nome deve ter ao menos 2 caracteres'],
			['roles', 'Selecione ao menos uma permissão.'],
		]);
	});

	it('faz trim do nome', () => {
		expect(
			grupoFormSchema.parse({
				nome: '  Suporte ',
				roles: ['usuarios-sistemas'],
			}).nome,
		).toBe('Suporte');
	});

	it('DTO: roles nulas → []', () => {
		expect(
			grupoSchema.parse({ id: '1', nome: 'G', roles: null }).roles,
		).toEqual([]);
	});
});
