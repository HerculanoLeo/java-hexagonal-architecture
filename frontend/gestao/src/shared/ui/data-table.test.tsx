import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ValueOf } from '@/shared/lib/types';
import { SortOrder } from '@/shared/model/list-search';

import { DataTable } from './data-table';
import type { DataTableColumn } from './data-table';

interface Row {
	id: string;
	nome: string;
}

const RowSortKey = { NOME: 'nome' } as const;
type RowSortKey = ValueOf<typeof RowSortKey>;

const columns: Array<DataTableColumn<Row, RowSortKey>> = [
	{
		id: 'nome',
		header: 'Nome',
		sortKey: RowSortKey.NOME,
		cell: (row) => row.nome,
	},
];

const rows: Array<Row> = [
	{ id: '1', nome: 'Ana' },
	{ id: '2', nome: 'Bia' },
];

describe('DataTable', () => {
	it('expõe aria-sort e alterna a direção ao clicar no cabeçalho', () => {
		const onChange = vi.fn();
		render(
			<DataTable
				caption="Pessoas"
				columns={columns}
				rows={rows}
				getRowKey={(row) => row.id}
				sort={{ by: RowSortKey.NOME, order: SortOrder.ASC, onChange }}
			/>,
		);
		const table = screen.getByRole('table', { name: 'Pessoas' });
		const header = within(table).getByRole('columnheader', { name: /Nome/ });
		expect(header).toHaveAttribute('aria-sort', 'ascending');

		fireEvent.click(within(header).getByRole('button'));
		expect(onChange).toHaveBeenCalledWith(RowSortKey.NOME, SortOrder.DESC);
	});

	it('mostra estado vazio', () => {
		render(
			<DataTable
				caption="Pessoas"
				columns={columns}
				rows={[]}
				getRowKey={(row) => row.id}
			/>,
		);
		expect(screen.getByText('Nenhum registro encontrado.')).toBeInTheDocument();
	});

	it('expande sub-linhas', () => {
		render(
			<DataTable
				caption="Pessoas"
				columns={columns}
				rows={rows}
				getRowKey={(row) => row.id}
				renderExpanded={(row) => <p>Detalhes de {row.nome}</p>}
				expandLabel={(row) => `Sessões de ${row.nome}`}
			/>,
		);
		const table = screen.getByRole('table');
		const toggle = within(table).getByRole('button', {
			name: 'Sessões de Ana',
		});
		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		fireEvent.click(toggle);
		expect(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(within(table).getByText('Detalhes de Ana')).toBeInTheDocument();
	});

	it('paginação chama onPageChange', () => {
		const onPageChange = vi.fn();
		render(
			<DataTable
				caption="Pessoas"
				columns={columns}
				rows={rows}
				getRowKey={(row) => row.id}
				pagination={{ page: 1, pageCount: 3, total: 25, onPageChange }}
			/>,
		);
		expect(screen.getByRole('button', { name: /Anterior/ })).toBeDisabled();
		fireEvent.click(screen.getByRole('button', { name: /Próxima/ }));
		expect(onPageChange).toHaveBeenCalledWith(2);
	});
});
