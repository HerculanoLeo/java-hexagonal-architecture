import { useState } from 'react';
import { Link, getRouteApi } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';

import {
	GrupoSortKey,
	grupoQueryOptions,
	gruposQueryOptions,
	toGrupoFilter,
} from '@/entities/grupo';
import type { Grupo, GrupoSearch } from '@/entities/grupo';
import { roleLabelByName, rolesQueryOptions } from '@/entities/role';
import type { Role } from '@/entities/role';
import { DeleteGrupoButton } from '@/features/grupo-delete';
import { GrupoForm } from '@/features/grupo-editor';
import { ContentLayout } from '@/widgets/content-layout';
import type { Breadcrumb } from '@/widgets/content-layout';
import { SortOrder, paginate, sortRows } from '@/shared/model/list-search';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { DataTable } from '@/shared/ui/data-table';
import type { DataTableColumn } from '@/shared/ui/data-table';
import { FilterBar } from '@/shared/ui/filter-bar';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

const listRoute = getRouteApi('/_auth/administracao/acesso/grupos/');
const editRoute = getRouteApi('/_auth/administracao/acesso/grupos/$grupoId');

const gruposBreadcrumbs: Array<Breadcrumb> = [
	{ label: 'Início', to: '/' },
	{ label: 'Administração' },
	{ label: 'Acesso' },
	{ label: 'Grupos', to: '/administracao/acesso/grupos' },
];

const sortAccessors: Record<GrupoSortKey, (row: Grupo) => unknown> = {
	[GrupoSortKey.NOME]: (row) => row.nome,
};

function buildColumns(
	roles: ReadonlyArray<Role>,
): Array<DataTableColumn<Grupo, GrupoSortKey>> {
	return [
		{
			id: 'nome',
			header: 'Nome',
			sortKey: GrupoSortKey.NOME,
			className: 'font-medium',
			cell: (row) => row.nome,
		},
		{
			id: 'roles',
			header: 'Permissões',
			cell: (row) =>
				row.roles.length ? (
					<ul className="flex flex-wrap gap-1.5">
						{row.roles.map((role) => (
							<li key={role}>
								<Badge variant="secondary">
									{roleLabelByName(role, roles)}
								</Badge>
							</li>
						))}
					</ul>
				) : (
					<span className="text-muted-foreground">Nenhuma</span>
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
						to="/administracao/acesso/grupos/$grupoId"
						params={{ grupoId: row.id }}
						aria-label={`Editar ${row.nome}`}
					>
						<Pencil />
						Editar
					</Link>
				</Button>
			),
		},
	];
}

function GruposFilters({ search }: { search: GrupoSearch }) {
	const navigate = listRoute.useNavigate();
	const [nome, setNome] = useState(search.nome ?? '');
	return (
		<FilterBar
			onSubmit={() =>
				void navigate({
					search: (prev) => ({
						...prev,
						nome: nome.trim() || undefined,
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
		</FilterBar>
	);
}

export function GruposListPage() {
	const search = listRoute.useSearch();
	const navigate = listRoute.useNavigate();
	const { data } = useSuspenseQuery(gruposQueryOptions(toGrupoFilter(search)));
	const { data: roles } = useSuspenseQuery(rolesQueryOptions());

	const order = search.order ?? SortOrder.ASC;
	const sorted = sortRows(
		data,
		search.sort ? sortAccessors[search.sort] : undefined,
		order,
	);
	const page = paginate(sorted, search.page);

	return (
		<ContentLayout
			breadcrumbs={gruposBreadcrumbs}
			title="Grupos"
			description="Grupos de permissões atribuídos aos usuários."
			actions={
				<Button asChild>
					<Link to="/administracao/acesso/grupos/novo">
						<Plus />
						Adicionar
					</Link>
				</Button>
			}
		>
			<GruposFilters key={search.nome ?? ''} search={search} />
			<DataTable
				caption="Grupos"
				columns={buildColumns(roles)}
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

export function GrupoNovoPage() {
	const { data: roles } = useSuspenseQuery(rolesQueryOptions());
	return (
		<ContentLayout
			breadcrumbs={[...gruposBreadcrumbs, { label: 'Novo' }]}
			title="Novo Grupo"
		>
			<Card>
				<CardContent className="pt-6">
					<GrupoForm roles={roles} />
				</CardContent>
			</Card>
		</ContentLayout>
	);
}

export function GrupoEditarPage() {
	const { grupoId } = editRoute.useParams();
	const { data: grupo } = useSuspenseQuery(grupoQueryOptions(grupoId));
	const { data: roles } = useSuspenseQuery(rolesQueryOptions());
	return (
		<ContentLayout
			breadcrumbs={[...gruposBreadcrumbs, { label: grupo.nome }]}
			title="Editar Grupo"
		>
			<Card>
				<CardContent className="pt-6">
					<GrupoForm
						key={grupo.id}
						roles={roles}
						grupo={grupo}
						actions={<DeleteGrupoButton grupo={grupo} />}
					/>
				</CardContent>
			</Card>
		</ContentLayout>
	);
}
