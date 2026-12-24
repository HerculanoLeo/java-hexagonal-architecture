import { z } from 'zod';

import type { ValueOf } from '@/shared/lib/types';

export const PAGE_SIZE = 10;

/** Opção "Todos" de selects de filtro (nunca vai para a URL). */
export const FILTER_ALL = 'todos';

export const SortOrder = {
	ASC: 'asc',
	DESC: 'desc',
} as const;
export type SortOrder = ValueOf<typeof SortOrder>;

export const sortOrderSchema = z.enum(SortOrder);

export function toggleSortOrder(order: SortOrder | undefined): SortOrder {
	return order === SortOrder.ASC ? SortOrder.DESC : SortOrder.ASC;
}

/** Texto opcional de filtro na URL (vazio → ausente). */
export const optionalSearchText = z
	.string()
	.trim()
	.optional()
	.transform((value) => value || undefined)
	.catch(undefined);

/** Paginação na URL: `page` ≥ 1 (inválido → 1). */
export const pageSearchSchema = z.coerce
	.number()
	.int()
	.min(1)
	.optional()
	.catch(undefined);

export interface Page<T> {
	items: Array<T>;
	page: number;
	pageCount: number;
	total: number;
}

export function paginate<T>(
	rows: ReadonlyArray<T>,
	page = 1,
	size = PAGE_SIZE,
): Page<T> {
	const pageCount = Math.max(1, Math.ceil(rows.length / size));
	const current = Math.min(Math.max(1, page), pageCount);
	return {
		items: rows.slice((current - 1) * size, current * size),
		page: current,
		pageCount,
		total: rows.length,
	};
}

const collator = new Intl.Collator('pt-BR', {
	sensitivity: 'base',
	numeric: true,
});

export function compareValues(a: unknown, b: unknown) {
	if (a === b) return 0;
	if (a === null || a === undefined || a === '') return 1;
	if (b === null || b === undefined || b === '') return -1;
	if (typeof a === 'number' && typeof b === 'number') return a - b;
	if (typeof a === 'boolean' && typeof b === 'boolean')
		return Number(a) - Number(b);
	return collator.compare(String(a), String(b));
}

export function sortRows<T>(
	rows: ReadonlyArray<T>,
	accessor: ((row: T) => unknown) | undefined,
	order: SortOrder = SortOrder.ASC,
) {
	if (!accessor) return [...rows];
	const direction = order === SortOrder.DESC ? -1 : 1;
	return [...rows].sort((a, b) => {
		const av = accessor(a);
		const bv = accessor(b);
		// Ausentes sempre no fim, independente da direção.
		if (av === null || av === undefined || av === '')
			return bv === null || bv === undefined || bv === '' ? 0 : 1;
		if (bv === null || bv === undefined || bv === '') return -1;
		return compareValues(av, bv) * direction;
	});
}
