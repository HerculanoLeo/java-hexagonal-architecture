import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';

import {
	MenuIcon,
	flattenMenuLeaves,
	navigationQueryOptions,
} from '@/entities/menu';
import { viewerProfileQueryOptions } from '@/entities/viewer';
import { ContentLayout } from '@/widgets/content-layout';
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/page-states';

export function HomePage() {
	const { data: profile } = useSuspenseQuery(viewerProfileQueryOptions());
	const { data: menus } = useSuspenseQuery(navigationQueryOptions());
	const shortcuts = flattenMenuLeaves(menus).filter((item) => item.route);
	const firstName = profile.nome.trim().split(/\s+/)[0] ?? '';

	return (
		<ContentLayout
			title={`Olá, ${firstName}`}
			description="Bem-vindo ao painel administrativo."
		>
			{shortcuts.length === 0 ? (
				<EmptyState title="Nenhum atalho disponível para o seu perfil." />
			) : (
				<ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{shortcuts.map((item) => (
						<li key={item.id}>
							<Link
								to={item.route as LinkProps['to']}
								className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<Card className="h-full transition-colors hover:border-primary/40 hover:bg-accent/40">
									<CardHeader className="flex flex-row items-start gap-4">
										<span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
											<MenuIcon name={item.icon} className="size-5" />
										</span>
										<div className="space-y-1">
											<CardTitle className="text-base">{item.label}</CardTitle>
											{item.description && (
												<CardDescription>{item.description}</CardDescription>
											)}
										</div>
									</CardHeader>
								</Card>
							</Link>
						</li>
					))}
				</ul>
			)}
		</ContentLayout>
	);
}
