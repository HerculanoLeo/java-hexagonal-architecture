import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight, KeyRound, UserRound } from 'lucide-react';

import { viewerProfileQueryOptions } from '@/entities/viewer';
import { MeusDadosForm } from '@/features/meus-dados';
import { TrocarSenhaForm } from '@/features/trocar-senha';
import { ContentLayout } from '@/widgets/content-layout';
import type { Breadcrumb } from '@/widgets/content-layout';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/ui/card';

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
