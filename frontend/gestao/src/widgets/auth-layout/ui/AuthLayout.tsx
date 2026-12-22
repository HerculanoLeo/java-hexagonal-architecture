import type { PropsWithChildren } from 'react';

import { useBranding } from '@/entities/platform-settings';

interface AuthLayoutProps extends PropsWithChildren {
	title: string;
	description?: string;
}

/** Layout público (login, erros fora do shell): painel de branding + conteúdo. */
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
	const branding = useBranding();

	return (
		<div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
			<aside className="shell-gradient relative hidden flex-col justify-between p-10 lg:flex">
				<img
					src={branding.logoSrc}
					alt={branding.projectName}
					className="max-h-10 max-w-40 object-contain"
				/>
				<div className="space-y-2">
					<p className="text-3xl font-semibold tracking-tight">{title}</p>
					{description && (
						<p className="text-sm text-shell-muted">{description}</p>
					)}
				</div>
				<p className="text-xs text-shell-muted">{branding.projectName}</p>
			</aside>
			<main className="flex flex-col items-center justify-center bg-muted/40 p-6 sm:p-10">
				<div className="mb-8 w-full max-w-md">
					<img
						src={branding.logoSrc}
						alt={branding.projectName}
						className="mb-3 max-h-10 max-w-40 object-contain lg:hidden"
					/>
					<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
					{description && (
						<p className="mt-1 text-sm text-muted-foreground">{description}</p>
					)}
				</div>
				<div className="w-full max-w-md">{children}</div>
			</main>
		</div>
	);
}
