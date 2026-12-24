import {getRouteApi} from '@tanstack/react-router';
import {useSuspenseQuery} from '@tanstack/react-query';

import type {HistoricoLogin, HistoricoLoginSearch, TipoLoginFiltro,} from '@/entities/historico-login';
import {
    historicoLoginListQueryOptions,
    HistoricoLoginSortKey,
    parseTipoLoginFiltro,
    TIPO_LOGIN_OPTIONS,
    tipoLoginLabel,
    toHistoricoLoginFilter,
} from '@/entities/historico-login';
import {ContentLayout} from '@/widgets/content-layout';
import {useDateFormat} from '@/shared/config/app-info';
import {FILTER_ALL, paginate, SortOrder, sortRows,} from '@/shared/model/list-search';
import type {DataTableColumn} from '@/shared/ui/data-table';
import {DataTable} from '@/shared/ui/data-table';
import {FilterBar} from '@/shared/ui/filter-bar';
import {useAppForm} from '@/shared/ui/form';

import {segurancaBreadcrumbs} from './breadcrumbs';

const routeApi = getRouteApi('/_auth/administracao/seguranca/historico-logins');

const sortAccessors: Record<
	HistoricoLoginSortKey,
	(row: HistoricoLogin) => unknown
> = {
	[HistoricoLoginSortKey.DATA_EVENTO]: (row) => row.dataEvento,
	[HistoricoLoginSortKey.NOME]: (row) => row.nome,
};

interface FilterValues {
	de: string;
	ate: string;
	email: string;
	tipo: TipoLoginFiltro | typeof FILTER_ALL;
	relacionadoId: string;
}

function HistoricoFilters({ search }: { search: HistoricoLoginSearch }) {
	const navigate = routeApi.useNavigate();
	const defaultValues: FilterValues = {
		de: search.de ?? '',
		ate: search.ate ?? '',
		email: search.email ?? '',
		tipo: search.tipo ?? FILTER_ALL,
		relacionadoId: search.relacionadoId ?? '',
	};
	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await navigate({
				search: (prev) => ({
					...prev,
					de: value.de || undefined,
					ate: value.ate || undefined,
					email: value.email.trim() || undefined,
					tipo: parseTipoLoginFiltro(value.tipo),
					relacionadoId: value.relacionadoId.trim() || undefined,
					page: undefined,
				}),
			});
		},
	});

	return (
		<form.AppForm>
			<FilterBar
				onSubmit={() => void form.handleSubmit()}
				onClear={() => void navigate({ search: {} })}
			>
				<form.AppField name="de">
					{(field) => <field.DateField label="Data de" />}
				</form.AppField>
				<form.AppField name="ate">
					{(field) => <field.DateField label="Data até" />}
				</form.AppField>
				<form.AppField name="email">
					{(field) => <field.TextField label="E-mail" type="search" />}
				</form.AppField>
				<form.AppField name="tipo">
					{(field) => (
						<field.SelectField
							label="Tipo"
							options={[
								{ value: FILTER_ALL, label: 'Todos' },
								...TIPO_LOGIN_OPTIONS,
							]}
						/>
					)}
				</form.AppField>
				<form.AppField name="relacionadoId">
					{(field) => <field.TextField label="Tenant" className="font-mono" />}
				</form.AppField>
			</FilterBar>
		</form.AppForm>
	);
}

export function HistoricoLoginsPage() {
	const search = routeApi.useSearch();
	const navigate = routeApi.useNavigate();
	const format = useDateFormat();
	const { data } = useSuspenseQuery(
		historicoLoginListQueryOptions(toHistoricoLoginFilter(search)),
	);

	const sortBy = search.sort ?? HistoricoLoginSortKey.DATA_EVENTO;
	const order = search.order ?? (search.sort ? SortOrder.ASC : SortOrder.DESC);
	const page = paginate(
		sortRows(data, sortAccessors[sortBy], order),
		search.page,
	);

	const columns: Array<DataTableColumn<HistoricoLogin, HistoricoLoginSortKey>> =
		[
			{
				id: 'dataEvento',
				header: 'Data',
				sortKey: HistoricoLoginSortKey.DATA_EVENTO,
				className: 'whitespace-nowrap',
				cell: (row) => format.dateTime(row.dataEvento),
			},
			{
				id: 'nome',
				header: 'Usuário',
				sortKey: HistoricoLoginSortKey.NOME,
				cell: (row) => row.nome || '—',
			},
			{
				id: 'email',
				header: 'E-mail',
				cell: (row) => <span className="break-all">{row.email ?? '—'}</span>,
			},
			{ id: 'tipo', header: 'Tipo', cell: (row) => tipoLoginLabel(row.tipo) },
			{
				id: 'tenant',
				header: 'Tenant',
				cell: (row) => (
					<span className="font-mono text-xs">{row.relacionadoId ?? '—'}</span>
				),
			},
			{ id: 'ip', header: 'IP', cell: (row) => row.ip ?? '—' },
			{
				id: 'userAgent',
				header: 'User-agent',
				cell: (row) =>
					row.userAgent ? (
						<span className="block max-w-56 truncate" title={row.userAgent}>
							{row.userAgent}
						</span>
					) : (
						'—'
					),
			},
		];

	return (
		<ContentLayout
			breadcrumbs={[...segurancaBreadcrumbs, { label: 'Histórico de logins' }]}
			title="Histórico de logins"
			description="Tentativas de acesso registradas na plataforma."
			maxWidth="full"
		>
			<HistoricoFilters
				key={[
					search.de,
					search.ate,
					search.email,
					search.tipo,
					search.relacionadoId,
				].join('|')}
				search={search}
			/>
			<DataTable
				caption="Histórico de logins"
				columns={columns}
				rows={page.items}
				getRowKey={(row) => row.id}
				sort={{
					by: sortBy,
					order,
					onChange: (sort, nextOrder) =>
						void navigate({
							search: (prev) => ({
								...prev,
								sort,
								order: nextOrder,
								page: undefined,
							}),
							replace: true,
						}),
				}}
				pagination={{
					page: page.page,
					pageCount: page.pageCount,
					total: page.total,
					onPageChange: (next) =>
						void navigate({
							search: (prev) => ({
								...prev,
								page: next > 1 ? next : undefined,
							}),
						}),
				}}
			/>
		</ContentLayout>
	);
}
