import { useState } from 'react';
import { Link, getRouteApi } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';

import {
	UsuarioSortKey,
	toUsuarioFilter,
	usuariosQueryOptions,
} from '@/entities/usuario';
import type { Usuario, UsuarioSearch } from '@/entities/usuario';
import { ContentLayout } from '@/widgets/content-layout';
import {
	FILTER_ALL,
	SortOrder,
	paginate,
	sortRows,
} from '@/shared/model/list-search';
import {
	ativoInativoStatus,
	statusOptions,
	statusSchema,
} from '@/shared/model/status';
import type { Status } from '@/shared/model/status';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { DataTable } from '@/shared/ui/data-table';
import type { DataTableColumn } from '@/shared/ui/data-table';
import { FilterBar } from '@/shared/ui/filter-bar';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { StatusBadge } from '@/shared/ui/status-badge';

import { usuariosBreadcrumbs } from './breadcrumbs';

const routeApi = getRouteApi('/_auth/administracao/acesso/usuarios/');

const sortAccessors: Record<UsuarioSortKey, (row: Usuario) => unknown> = {
	[UsuarioSortKey.NOME]: (row) => row.nome,
	[UsuarioSortKey.STATUS]: (row) => row.status,
};

const columns: Array<DataTableColumn<Usuario, UsuarioSortKey>> = [
	{
		id: 'nome',
		header: 'Nome',
		sortKey: UsuarioSortKey.NOME,
		cell: (row) => (
			<span className="flex flex-wrap items-center gap-2 font-medium">
				{row.nome}
				{row.main && <Badge variant="secondary">Principal</Badge>}
			</span>
		),
	},
	{
		id: 'email',
		header: 'E-mail',
		cell: (row) => <span className="break-all">{row.email}</span>,
	},
	{
		id: 'status',
		header: 'Status',
		sortKey: UsuarioSortKey.STATUS,
		cell: (row) => (
			<StatusBadge status={row.status} definition={ativoInativoStatus} />
		),
	},
	{
		id: 'acoes',
		header: 'Ações',
		hideLabelOnMobile: true,
		headerClassName: 'text-right',
		className: 'text-right',
		cell: (row) => (
			<Button variant="ghost" size="sm" asChild>
				<Link
					to="/administracao/acesso/usuarios/$usuarioId"
					params={{ usuarioId: row.id }}
					aria-label={`Editar ${row.nome}`}
				>
					<Pencil />
					Editar
				</Link>
			</Button>
		),
	},
];

function UsuariosFilters({ search }: { search: UsuarioSearch }) {
	const navigate = routeApi.useNavigate();
	const [nome, setNome] = useState(search.nome ?? '');
	const [email, setEmail] = useState(search.email ?? '');
	const [status, setStatus] = useState<Status | typeof FILTER_ALL>(
		search.status ?? FILTER_ALL,
	);

	return (
		<FilterBar
			onSubmit={() =>
				void navigate({
					search: (prev) => ({
						...prev,
						nome: nome.trim() || undefined,
						email: email.trim() || undefined,
						status: statusSchema.safeParse(status).data,
						page: undefined,
					}),
				})
			}
			onClear={() => void navigate({ search: {} })}
		>
			<div className="flex flex-col gap-2">
				<Label htmlFor="filtro-nome">Nome</Label>
				<Input
					id="filtro-nome"
					value={nome}
					onChange={(e) => setNome(e.target.value)}
				/>
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="filtro-email">E-mail</Label>
				<Input
					id="filtro-email"
					type="search"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
				/>
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="filtro-status">Status</Label>
				<Select
					value={status}
					onValueChange={(value) =>
						setStatus(statusSchema.safeParse(value).data ?? FILTER_ALL)
					}
				>
					<SelectTrigger id="filtro-status" className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value={FILTER_ALL}>Todos</SelectItem>
						{statusOptions.map((option) => (
							<SelectItem key={option.value} value={option.value}>
								{option.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
		</FilterBar>
	);
}

export function UsuariosListPage() {
	const search = routeApi.useSearch();
	const navigate = routeApi.useNavigate();
	const { data } = useSuspenseQuery(
		usuariosQueryOptions(toUsuarioFilter(search)),
	);

	const order = search.order ?? SortOrder.ASC;
	const sorted = sortRows(
		data,
		search.sort ? sortAccessors[search.sort] : undefined,
		order,
	);
	const page = paginate(sorted, search.page);

	return (
		<ContentLayout
			breadcrumbs={usuariosBreadcrumbs}
			title="Usuários"
			description="Usuários com acesso ao painel administrativo."
			actions={
				<Button asChild>
					<Link to="/administracao/acesso/usuarios/novo">
						<Plus />
						Adicionar
					</Link>
				</Button>
			}
		>
			<UsuariosFilters
				key={`${search.nome ?? ''}|${search.email ?? ''}|${search.status ?? ''}`}
				search={search}
			/>
			<DataTable
				caption="Usuários"
				columns={columns}
				rows={page.items}
				getRowKey={(row) => row.id}
				sort={{
					by: search.sort,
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
