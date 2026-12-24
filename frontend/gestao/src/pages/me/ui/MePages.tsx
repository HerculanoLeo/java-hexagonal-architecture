import {useState} from 'react';
import {Link, useNavigate} from '@tanstack/react-router';
import {useMutation, useQueryClient, useSuspenseQuery,} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {ChevronRight, KeyRound, LogOut, MonitorSmartphone, UserRound,} from 'lucide-react';

import type {SessaoAtiva} from '@/entities/session';
import {mySessionsQueryOptions, revokeAllMySessions, revokeMySession, sessionKeys,} from '@/entities/session';
import {viewerProfileQueryOptions} from '@/entities/viewer';
import {MeusDadosForm} from '@/features/meus-dados';
import {TrocarSenhaForm} from '@/features/trocar-senha';
import type {Breadcrumb} from '@/widgets/content-layout';
import {ContentLayout} from '@/widgets/content-layout';
import {useDateFormat} from '@/shared/config/app-info';
import {appToast} from '@/shared/lib/toast';
import {Badge} from '@/shared/ui/badge';
import {Button} from '@/shared/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle,} from '@/shared/ui/card';
import {ConfirmDialog} from '@/shared/ui/confirm-dialog';

const meBreadcrumbs: Array<Breadcrumb> = [
	{ label: 'Início', to: '/' },
	{ label: 'Meu Perfil', to: '/me' },
];

const cards = [
	{
		to: '/me/dados' as const,
		title: 'Meus Dados',
		description: 'Consulte e atualize suas informações pessoais.',
		icon: UserRound,
	},
	{
		to: '/me/senha' as const,
		title: 'Trocar Senha',
		description: 'Altere a senha de acesso ao sistema.',
		icon: KeyRound,
	},
	{
		to: '/me/sessoes' as const,
		title: 'Minhas Sessões',
		description: 'Visualize dispositivos conectados e encerre sessões ativas.',
		icon: MonitorSmartphone,
	},
];

export function MeuPerfilPage() {
	return (
		<ContentLayout breadcrumbs={meBreadcrumbs} title="Meu Perfil">
			<ul className="grid gap-4 md:grid-cols-2">
				{cards.map(({ to, title, description, icon: Icon }) => (
					<li key={to}>
						<Link
							to={to}
							className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						>
							<Card className="transition-colors hover:border-primary/40 hover:bg-accent/40">
								<CardHeader className="flex flex-row items-center gap-4">
									<span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
										<Icon className="size-5" aria-hidden />
									</span>
									<div className="flex-1 space-y-1">
										<CardTitle className="text-base">{title}</CardTitle>
										<CardDescription>{description}</CardDescription>
									</div>
									<ChevronRight
										className="size-4 text-muted-foreground"
										aria-hidden
									/>
								</CardHeader>
							</Card>
						</Link>
					</li>
				))}
			</ul>
		</ContentLayout>
	);
}

export function MeusDadosPage() {
	const { data: profile } = useSuspenseQuery(viewerProfileQueryOptions());
	return (
		<ContentLayout
			breadcrumbs={[...meBreadcrumbs, { label: 'Meus Dados' }]}
			title="Meus Dados"
		>
			<Card>
				<CardContent className="pt-6">
					<MeusDadosForm profile={profile} />
				</CardContent>
			</Card>
		</ContentLayout>
	);
}

export function TrocarSenhaPage() {
	return (
		<ContentLayout
			breadcrumbs={[...meBreadcrumbs, { label: 'Trocar Senha' }]}
			title="Trocar Senha"
		>
			<Card>
				<CardContent className="pt-6">
					<TrocarSenhaForm />
				</CardContent>
			</Card>
		</ContentLayout>
	);
}

export function MinhasSessoesPage() {
	const { data } = useSuspenseQuery(mySessionsQueryOptions());
	const format = useDateFormat();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const revokeOne = useServerFn(revokeMySession);
	const revokeAll = useServerFn(revokeAllMySessions);
	const [sessionToRevoke, setSessionToRevoke] = useState<SessaoAtiva | null>(
		null,
	);
	const [revokeAllOpen, setRevokeAllOpen] = useState(false);

	const revokeOneMutation = useMutation({
		mutationFn: (id: string) => revokeOne({ data: { id } }),
		onSuccess: async ({ self }) => {
			setSessionToRevoke(null);
			appToast.sucesso('Sessão revogada');
			if (self) {
				await navigate({ to: '/login' });
				return;
			}
			await queryClient.invalidateQueries({ queryKey: sessionKeys.mine() });
		},
	});

	const revokeAllMutation = useMutation({
		mutationFn: () => revokeAll(),
		onSuccess: async () => {
			setRevokeAllOpen(false);
			appToast.sucesso('Todas as sessões foram revogadas');
			await navigate({ to: '/login' });
		},
	});

	return (
		<ContentLayout
			breadcrumbs={[...meBreadcrumbs, { label: 'Minhas Sessões' }]}
			title="Minhas Sessões"
			actions={
				data.sessions.length > 0 ? (
					<Button
						variant="destructive"
						size="sm"
						onClick={() => setRevokeAllOpen(true)}
					>
						<LogOut className="size-4" aria-hidden />
						Revogar todas
					</Button>
				) : null
			}
		>
			<Card>
				<CardHeader>
					<CardTitle className="text-base">Sessões ativas</CardTitle>
					<CardDescription>
						Encerrar uma sessão desconecta o dispositivo no sistema e no
						provedor de identidade.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{data.sessions.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							Nenhuma sessão ativa encontrada.
						</p>
					) : (
						<ul className="divide-y">
							{data.sessions.map((session) => {
								const isCurrent = session.id === data.currentSessionId;
								return (
									<li
										key={session.id}
										className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="space-y-1 text-sm">
											<div className="flex flex-wrap items-center gap-2">
												<span className="font-medium">
													{session.ipAddress ?? 'IP desconhecido'}
												</span>
												{isCurrent && (
													<Badge variant="secondary">Sessão atual</Badge>
												)}
											</div>
											{session.userAgent && (
												<p className="line-clamp-1 text-xs text-muted-foreground">
													{session.userAgent}
												</p>
											)}
											<p className="text-xs text-muted-foreground">
												Iniciada em {format.dateTime(session.createdAt)} ·
												Último acesso em {format.dateTime(session.lastSeenAt)}
											</p>
										</div>
										<Button
											variant="outline"
											size="sm"
											onClick={() => setSessionToRevoke(session)}
										>
											Revogar{isCurrent ? ' (sua sessão)' : ''}
										</Button>
									</li>
								);
							})}
						</ul>
					)}
				</CardContent>
			</Card>

			<ConfirmDialog
				open={Boolean(sessionToRevoke)}
				onOpenChange={(open) => {
					if (!open) setSessionToRevoke(null);
				}}
				title="Revogar sessão"
				description="Encerrar esta sessão? O dispositivo precisará fazer login novamente."
				confirmLabel="Revogar"
				confirmVariant="destructive"
				pending={revokeOneMutation.isPending}
				onConfirm={() => {
					if (sessionToRevoke) revokeOneMutation.mutate(sessionToRevoke.id);
				}}
			/>

			<ConfirmDialog
				open={revokeAllOpen}
				onOpenChange={setRevokeAllOpen}
				title="Revogar todas as sessões"
				description="Encerrar todas as suas sessões ativas, incluindo a sessão atual?"
				confirmLabel="Revogar todas"
				confirmVariant="destructive"
				pending={revokeAllMutation.isPending}
				onConfirm={() => revokeAllMutation.mutate()}
			/>
		</ContentLayout>
	);
}
