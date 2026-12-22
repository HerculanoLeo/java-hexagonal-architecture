import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import {
	SortOrder,
	optionalSearchText,
	pageSearchSchema,
	paginate,
	sortRows,
	toggleSortOrder,
} from './list-search';

describe('list-search', () => {
	it('normaliza search params inválidos', () => {
		const schema = z.object({
			nome: optionalSearchText,
			page: pageSearchSchema,
		});
		expect(schema.parse({ nome: '  ', page: '0' })).toEqual({
			nome: undefined,
			page: undefined,
		});
		expect(schema.parse({ nome: ' Ana ', page: '3' })).toEqual({
			nome: 'Ana',
			page: 3,
		});
		expect(schema.parse({ page: 'abc' })).toEqual({
			nome: undefined,
			page: undefined,
		});
	});

	it('pagina e limita a página ao intervalo válido', () => {
		const rows = Array.from({ length: 23 }, (_, i) => i);
		expect(paginate(rows, 3)).toEqual({
			items: [20, 21, 22],
			page: 3,
			pageCount: 3,
			total: 23,
		});
		expect(paginate(rows, 99).page).toBe(3);
		expect(paginate([], 1)).toEqual({
			items: [],
			page: 1,
			pageCount: 1,
			total: 0,
		});
	});

	it('ordena com collation pt-BR e mantém vazios no fim', () => {
		const rows = [{ n: 'beta' }, { n: '' }, { n: 'Álvaro' }, { n: 'alfa' }];
		expect(sortRows(rows, (r) => r.n, SortOrder.ASC).map((r) => r.n)).toEqual([
			'alfa',
			'Álvaro',
			'beta',
			'',
		]);
		expect(sortRows(rows, (r) => r.n, SortOrder.DESC).map((r) => r.n)).toEqual([
			'beta',
			'Álvaro',
			'alfa',
			'',
		]);
		expect(sortRows(rows, undefined)).toEqual(rows);
	});

	it('alterna a direção de ordenação', () => {
		expect(toggleSortOrder(SortOrder.ASC)).toBe(SortOrder.DESC);
		expect(toggleSortOrder(SortOrder.DESC)).toBe(SortOrder.ASC);
		expect(toggleSortOrder(undefined)).toBe(SortOrder.ASC);
	});
});
