import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	ChevronLeft,
	ChevronRight,
	ChevronDown,
} from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { SortOrder, toggleSortOrder } from '@/shared/model/list-search';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/page-states';

export interface DataTableColumn<TRow, TSortKey extends string = string> {
	id: string;
	header: string;
	cell: (row: TRow) => ReactNode;
	/** Chave de ordenação (URL `sort`); ausente → coluna não ordenável. */
	sortKey?: TSortKey;
	className?: string;
	headerClassName?: string;
	/** Oculta o rótulo no cartão mobile (ex.: coluna de ações). */
	hideLabelOnMobile?: boolean;
}

export interface DataTableSort<TSortKey extends string> {
	by?: TSortKey;
	order: SortOrder;
	onChange: (by: TSortKey, order: SortOrder) => void;
}

export interface DataTablePagination {
	page: number;
	pageCount: number;
	total: number;
	onPageChange: (page: number) => void;
}

interface DataTableProps<TRow, TSortKey extends string> {
	caption: string;
	columns: ReadonlyArray<DataTableColumn<TRow, TSortKey>>;
	rows: ReadonlyArray<TRow>;
	getRowKey: (row: TRow) => string;
	sort?: DataTableSort<TSortKey>;
	pagination?: DataTablePagination;
	empty?: ReactNode;
	/** Conteúdo expansível abaixo da linha (sub-linhas). */
	renderExpanded?: (row: TRow) => ReactNode;
	canExpand?: (row: TRow) => boolean;
	expandLabel?: (row: TRow) => string;
}

function nextOrder<TSortKey extends string>(
	sort: DataTableSort<TSortKey>,
	key: TSortKey,
): SortOrder {
	return sort.by === key ? toggleSortOrder(sort.order) : SortOrder.ASC;
}

function SortHeader<TRow, TSortKey extends string>({
	column,
	sort,
}: {
	column: DataTableColumn<TRow, TSortKey>;
	sort?: DataTableSort<TSortKey>;
}) {
	const key = column.sortKey;
	if (!key || !sort) return <>{column.header}</>;
	const active = sort.by === key;
	const Icon = !active
		? ArrowUpDown
		: sort.order === SortOrder.ASC
			? ArrowUp
			: ArrowDown;
	return (
		<button
			type="button"
			className="-mx-2 inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			onClick={() => sort.onChange(key, nextOrder(sort, key))}
		>
			{column.header}
			<Icon className={cn('size-3.5', !active && 'opacity-50')} aria-hidden />
			<span className="sr-only">
				{active
					? sort.order === SortOrder.ASC
						? '(crescente)'
						: '(decrescente)'
					: '(ordenar)'}
			</span>
		</button>
	);
}

function ariaSort<TRow, TSortKey extends string>(
	column: DataTableColumn<TRow, TSortKey>,
	sort?: DataTableSort<TSortKey>,
) {
	if (!column.sortKey || !sort) return undefined;
	if (sort.by !== column.sortKey) return 'none' as const;
	return sort.order === SortOrder.ASC
		? ('ascending' as const)
		: ('descending' as const);
}

/**
 * Tabela de listagem: ordenação/paginação controladas (normalmente pela URL),
 * cartões no mobile e linhas expansíveis.
 */
export function DataTable<TRow, TSortKey extends string = string>({
	caption,
	columns,
	rows,
	getRowKey,
	sort,
	pagination,
	empty,
	renderExpanded,
	canExpand = () => true,
	expandLabel = () => 'Detalhes',
}: DataTableProps<TRow, TSortKey>) {
	const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

	const toggle = (key: string) =>
		setExpanded((prev) => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});

	if (rows.length === 0) {
		return <>{empty ?? <EmptyState />}</>;
	}

	const expandable = Boolean(renderExpanded);
	const colSpan = columns.length + (expandable ? 1 : 0);

	return (
		<div className="space-y-4">
			<div className="hidden overflow-x-auto rounded-lg border md:block">
				<table className="w-full text-sm">
					<caption className="sr-only">{caption}</caption>
					<thead className="bg-muted/50 text-left text-muted-foreground">
						<tr>
							{expandable && (
								<th scope="col" className="w-10 px-3 py-3">
									<span className="sr-only">Expandir</span>
								</th>
							)}
							{columns.map((column) => (
								<th
									key={column.id}
									scope="col"
									aria-sort={ariaSort(column, sort)}
									className={cn(
										'px-4 py-3 font-medium',
										column.headerClassName,
									)}
								>
									<SortHeader column={column} sort={sort} />
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => {
							const key = getRowKey(row);
							const isOpen = expanded.has(key);
							const rowExpandable = expandable && canExpand(row);
							return (
								<Fragment key={key}>
									<tr className="border-t transition-colors hover:bg-muted/30">
										{expandable && (
											<td className="px-3 py-3">
												{rowExpandable && (
													<Button
														type="button"
														variant="ghost"
														size="icon-sm"
														aria-expanded={isOpen}
														aria-controls={`${key}-detalhes`}
														aria-label={expandLabel(row)}
														onClick={() => toggle(key)}
													>
														<ChevronDown
															className={cn(
																'transition-transform',
																!isOpen && '-rotate-90',
															)}
														/>
													</Button>
												)}
											</td>
										)}
										{columns.map((column) => (
											<td
												key={column.id}
												className={cn('px-4 py-3', column.className)}
											>
												{column.cell(row)}
											</td>
										))}
									</tr>
									{rowExpandable && isOpen && (
										<tr id={`${key}-detalhes`} className="bg-muted/20">
											<td colSpan={colSpan} className="px-4 py-3">
												{renderExpanded?.(row)}
											</td>
										</tr>
									)}
								</Fragment>
							);
						})}
					</tbody>
				</table>
			</div>

			<ul className="space-y-3 md:hidden" aria-label={caption}>
				{rows.map((row) => {
					const key = getRowKey(row);
					const isOpen = expanded.has(key);
					const rowExpandable = expandable && canExpand(row);
					return (
						<li key={key} className="space-y-2 rounded-lg border p-4 text-sm">
							<dl className="space-y-2">
								{columns.map((column) => (
									<div
										key={column.id}
										className="flex flex-wrap items-start justify-between gap-2"
									>
										{!column.hideLabelOnMobile && (
											<dt className="text-muted-foreground">{column.header}</dt>
										)}
										<dd
											className={cn(
												'min-w-0',
												column.hideLabelOnMobile && 'w-full',
											)}
										>
											{column.cell(row)}
										</dd>
									</div>
								))}
							</dl>
							{rowExpandable && (
								<>
									<Button
										type="button"
										variant="outline"
										size="sm"
										className="w-full"
										aria-expanded={isOpen}
										onClick={() => toggle(key)}
									>
										{expandLabel(row)}
										<ChevronDown
											className={cn(
												'transition-transform',
												isOpen && 'rotate-180',
											)}
										/>
									</Button>
									{isOpen && (
										<div className="border-t pt-2">{renderExpanded?.(row)}</div>
									)}
								</>
							)}
						</li>
					);
				})}
			</ul>

			{sort && (
				<div className="flex items-center gap-2 text-sm md:hidden">
					<span className="text-muted-foreground">Ordenar:</span>
					{columns
						.filter((column) => column.sortKey)
						.map((column) => (
							<Button
								key={column.id}
								type="button"
								size="sm"
								variant={sort.by === column.sortKey ? 'secondary' : 'ghost'}
								onClick={() => {
									const key = column.sortKey as TSortKey;
									sort.onChange(key, nextOrder(sort, key));
								}}
							>
								{column.header}
								{sort.by === column.sortKey &&
									(sort.order === SortOrder.ASC ? <ArrowUp /> : <ArrowDown />)}
							</Button>
						))}
				</div>
			)}

			{pagination && pagination.pageCount > 1 && <Pagination {...pagination} />}
		</div>
	);
}

export function Pagination({
	page,
	pageCount,
	total,
	onPageChange,
}: DataTablePagination) {
	return (
		<nav
			aria-label="Paginação"
			className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row"
		>
			<p className="text-muted-foreground">
				{total} {total === 1 ? 'registro' : 'registros'} · Página {page} de{' '}
				{pageCount}
			</p>
			<div className="flex gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={page <= 1}
					onClick={() => onPageChange(page - 1)}
				>
					<ChevronLeft />
					Anterior
				</Button>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={page >= pageCount}
					onClick={() => onPageChange(page + 1)}
				>
					Próxima
					<ChevronRight />
				</Button>
			</div>
		</nav>
	);
}
