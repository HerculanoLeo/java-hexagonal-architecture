import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { Link } from '@tanstack/react-router';
import { Menu } from 'lucide-react';

import { MenuLayout, useBranding } from '@/entities/platform-settings';
import type { MenuItem } from '@/entities/menu';
import { ThemeSwitcher } from '@/features/theme-switcher';
import { useAppInfo } from '@/shared/config/app-info';
import { Button } from '@/shared/ui/button';

import { AppMenuBar } from './AppMenuBar';
import { AppSidebarDrawer, AppSidebarFixed } from './AppSidebar';
import { AppUserMenu } from './AppUserMenu';

interface AppShellProps extends PropsWithChildren {
	menus: Array<MenuItem>;
	user: { name: string; grupo?: string | null };
}

/**
 * Shell autenticado. `menuLayout`:
 * - `hybrid`: topbar + menubar horizontal (desktop), drawer (mobile);
 * - `sidebar`: topbar + sidebar fixa (desktop), drawer (mobile).
 * Scroll: só o `<main>` rola; topbar, menubar e footer ficam fixos.
 */
export function AppShell({ menus, user, children }: AppShellProps) {
	const branding = useBranding();
	const [drawerOpen, setDrawerOpen] = useState(false);
	const sidebar = branding.menuLayout === MenuLayout.SIDEBAR;

	return (
		<div className="flex h-svh overflow-hidden bg-muted/50 text-foreground">
			<a
				href="#conteudo"
				className="sr-only z-50 rounded bg-background px-3 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
			>
				Pular para o conteúdo
			</a>
			{sidebar && <AppSidebarFixed menus={menus} />}
			<AppSidebarDrawer
				menus={menus}
				open={drawerOpen}
				onOpenChange={setDrawerOpen}
			/>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<header className="shell-gradient z-30 flex h-20 shrink-0 items-center border-b border-white/10 shadow-sm">
					<div className="flex h-full items-center border-r border-white/10 px-3 lg:hidden">
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							onClick={() => setDrawerOpen(true)}
							aria-label="Abrir menu"
							className="hover:bg-black/10 hover:text-inherit"
						>
							<Menu />
						</Button>
					</div>
					<div className="flex min-w-0 flex-1 items-center px-4 sm:px-6">
						<Link
							to="/"
							aria-label="Ir para a página inicial"
							className="flex h-10 w-36 shrink-0 items-center justify-center rounded-lg bg-black/10 transition-colors hover:bg-black/15"
						>
							<img
								src={branding.logoSrc}
								alt={branding.projectName}
								className="max-h-8 max-w-32 object-contain"
							/>
						</Link>
					</div>
					<div className="flex h-full items-center gap-2 border-l border-white/10 px-4 sm:px-6">
						<ThemeSwitcher />
						<AppUserMenu name={user.name} grupo={user.grupo} />
					</div>
				</header>

				{!sidebar && (
					<div className="hidden shrink-0 lg:block">
						<AppMenuBar menus={menus} />
					</div>
				)}

				<main
					id="conteudo"
					className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8"
				>
					{children}
				</main>
				<AppShellFooter />
			</div>
		</div>
	);
}

function AppShellFooter() {
	const branding = useBranding();
	const { version } = useAppInfo();
	return (
		<footer className="shrink-0 border-t bg-background/80 px-5 py-4 text-xs text-muted-foreground sm:px-8">
			<div className="grid gap-2 sm:grid-cols-3 sm:items-center">
				<span className="hidden sm:block" aria-hidden />
				<span className="text-center">
					© {new Date().getFullYear()} {branding.projectName}. Todos os direitos
					reservados.
				</span>
				<span className="text-center sm:text-right">Versão {version}</span>
			</div>
		</footer>
	);
}
