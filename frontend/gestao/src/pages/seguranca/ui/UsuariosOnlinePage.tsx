import { useSuspenseQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';

import { usuariosOnlineQueryOptions } from '@/entities/session';
import type { UsuarioOnline } from '@/entities/session';
import {
	RevokeAllSessionsButton,
	RevokeSessionButton,
} from '@/features/revoke-session';
import { ContentLayout } from '@/widgets/content-layout';
import { useDateFormat } from '@/shared/config/app-info';
import { DataTable } from '@/shared/ui/data-table';
import type { DataTableColumn } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/page-states';

import { segurancaBreadcrumbs } from './breadcrumbs';

export function UsuariosOnlinePage() {
	const { data, isFetching } = useSuspenseQuery(usuariosOnlineQueryOptions());
	const format = useDateFormat();

	const columns: Array<DataTableColumn<UsuarioOnline>> = [
		{
			id: 'nome',
			header: 'Nome',
			className: 'font-medium',
			cell: (row) => row.name,
		},
		{
			id: 'email',
			header: 'E-mail',
			cell: (row) => <span className="break-all">{row.email ?? '—'}</span>,
		},
		{ id: 'sessoes', header: 'Sessões', cell: (row) => row.sessionCount },
		{
			id: 'ultimaAtividade',
			header: 'Última atividade',
			className: 'whitespace-nowrap',
			cell: (row) => format.dateTime(row.lastActivityAt),
		},
		{
			id: 'acoes',
			header: 'Ações',
			hideLabelOnMobile: true,
			headerClassName: 'text-right',
			className: 'text-right',
			cell: (row) => (
				<RevokeAllSessionsButton
					usuario={row}
					isCurrentUser={row.subject === data.currentSubject}
				/>
			),
		},
	];

	const renderSessions = (usuario: UsuarioOnline) => (
		<div className="overflow-x-auto">
			<table className="w-full text-sm">
				<caption className="sr-only">Sessões de {usuario.name}</caption>
				<thead className="text-left text-muted-foreground">
					<tr>
						<th scope="col" className="px-2 py-2 font-medium">
							IP
						</th>
						<th scope="col" className="px-2 py-2 font-medium">
							Dispositivo
						</th>
						<th scope="col" className="px-2 py-2 font-medium">
							Início
						</th>
						<th scope="col" className="px-2 py-2 font-medium">
							Expiração
						</th>
						<th scope="col" className="px-2 py-2 text-right font-medium">
							<span className="sr-only">Ações</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{usuario.sessions.map((session) => (
						<tr key={session.id} className="border-t">
							<td className="px-2 py-2 font-mono text-xs">
								{session.ipAddress ?? '—'}
							</td>
							<td className="px-2 py-2">
								<span
									className="block max-w-64 truncate"
									title={session.userAgent ?? undefined}
								>
									{session.userAgent ?? '—'}
								</span>
							</td>
							<td className="px-2 py-2 whitespace-nowrap">
								{format.dateTime(session.createdAt)}
							</td>
							<td className="px-2 py-2 whitespace-nowrap">
								{format.dateTime(session.expiresAt)}
							</td>
							<td className="px-2 py-2 text-right">
								<RevokeSessionButton
									session={session}
									usuario={usuario}
									isCurrent={session.id === data.currentSessionId}
								/>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);

	return (
		<ContentLayout
			breadcrumbs={[...segurancaBreadcrumbs, { label: 'Usuários Online' }]}
			title="Usuários Online"
			description="Sessões ativas no painel. Atualizado a cada 30 segundos."
			actions={
				<span
					className="inline-flex items-center gap-2 text-sm text-muted-foreground"
					aria-live="polite"
				>
					<RefreshCw
						className={isFetching ? 'size-4 animate-spin' : 'size-4'}
						aria-hidden
					/>
					{isFetching
						? 'Atualizando...'
						: `${data.usuarios.length} usuário(s) online`}
				</span>
			}
		>
			<DataTable
				caption="Usuários online"
				columns={columns}
				rows={data.usuarios}
				getRowKey={(row) => row.subject}
				renderExpanded={renderSessions}
				expandLabel={(row) => `Sessões de ${row.name}`}
				empty={<EmptyState title="Nenhum usuário online." />}
			/>
		</ContentLayout>
	);
}
