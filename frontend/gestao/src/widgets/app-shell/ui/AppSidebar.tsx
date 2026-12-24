import { useState } from 'react';
import { useLocation } from '@tanstack/react-router';
import { ChevronDown, X } from 'lucide-react';

import { MenuIcon, containsActiveRoute, isRouteActive } from '@/entities/menu';
import type { MenuItem } from '@/entities/menu';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from '@/shared/ui/drawer';

import { MenuLink } from './MenuLink';
import {
	menuItemActive,
	menuItemInteractive,
	menuTitleActive,
	submenuActive,
	submenuInteractive,
} from './menu-styles';

export function AppSidebarFixed({ menus }: { menus: Array<MenuItem> }) {
	return (
		<aside
			aria-label="Menu lateral"
			className="shell-gradient hidden h-full w-72 shrink-0 flex-col border-r border-white/10 shadow-sm lg:flex"
		>
			<SidebarContent menus={menus} />
		</aside>
	);
}

export function AppSidebarDrawer({
	menus,
	open,
	onOpenChange,
}: {
	menus: Array<MenuItem>;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Drawer direction="left" open={open} onOpenChange={onOpenChange}>
			<DrawerContent className="shell-gradient flex h-full w-72 flex-col p-0 sm:max-w-72">
				<DrawerHeader className="sr-only">
					<DrawerTitle>Menu lateral</DrawerTitle>
					<DrawerDescription>Navegação principal do sistema</DrawerDescription>
				</DrawerHeader>
				<SidebarContent
					menus={menus}
					onNavigate={() => onOpenChange(false)}
					closable
				/>
			</DrawerContent>
		</Drawer>
	);
}

function SidebarContent({
	menus,
	onNavigate,
	closable = false,
}: {
	menus: Array<MenuItem>;
	onNavigate?: () => void;
	closable?: boolean;
}) {
	const pathname = useLocation({ select: (location) => location.pathname });

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-4">
				<p className="text-sm font-semibold tracking-tight">Menu</p>
				{closable && (
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						onClick={onNavigate}
						aria-label="Fechar menu"
						className="hover:bg-black/10 hover:text-inherit"
					>
						<X />
					</Button>
				)}
			</div>
			<nav
				aria-label="Navegação principal"
				className="min-h-0 flex-1 overflow-y-auto bg-popover p-3 text-popover-foreground"
			>
				<div className="space-y-3">
					{menus.map((menu) => {
						const active = containsActiveRoute(menu, pathname);
						return (
							<section key={menu.id} className="space-y-1">
								<h2
									className={cn(
										'flex items-center gap-2 px-3 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase',
										active && menuTitleActive,
									)}
								>
									<MenuIcon name={menu.icon} className="size-4" />
									{menu.label}
								</h2>
								{menu.items.map((item) => (
									<SidebarItem
										key={item.id}
										item={item}
										pathname={pathname}
										onNavigate={onNavigate}
									/>
								))}
							</section>
						);
					})}
				</div>
			</nav>
		</div>
	);
}

function SidebarItem({
	item,
	pathname,
	onNavigate,
	nested = false,
}: {
	item: MenuItem;
	pathname: string;
	onNavigate?: () => void;
	nested?: boolean;
}) {
	const active = containsActiveRoute(item, pathname);
	// O grupo que contém a rota ativa inicia aberto.
	const [open, setOpen] = useState(active);
	const interactive = nested ? submenuInteractive : menuItemInteractive;
	const activeClass = nested ? submenuActive : menuItemActive;

	if (item.items.length) {
		const panelId = `menu-${item.id}`;
		return (
			<div>
				<button
					type="button"
					className={cn(
						'flex w-full cursor-pointer items-start gap-3 px-3 py-2.5 text-left text-sm',
						interactive,
						active && !open && activeClass,
					)}
					onClick={() => setOpen((value) => !value)}
					aria-expanded={open}
					aria-controls={panelId}
				>
					<MenuIcon
						name={item.icon}
						className={cn(
							'mt-0.5 size-4 shrink-0',
							!active && 'text-muted-foreground',
						)}
					/>
					<ItemText item={item} />
					<ChevronDown
						className={cn(
							'mt-0.5 size-4 shrink-0 transition-transform',
							open && 'rotate-180',
						)}
					/>
				</button>
				<div
					id={panelId}
					className={cn(
						'grid transition-[grid-template-rows] duration-200 ease-out',
						open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
					)}
				>
					<div className="min-h-0 overflow-hidden">
						<div className="mt-1 ml-4 space-y-1 border-l pl-3">
							{item.items.map((child) => (
								<SidebarItem
									key={child.id}
									item={child}
									pathname={pathname}
									onNavigate={onNavigate}
									nested
								/>
							))}
						</div>
					</div>
				</div>
			</div>
		);
	}

	const leafActive = isRouteActive(pathname, item.route);
	return (
		<MenuLink
			item={item}
			active={leafActive}
			onClick={onNavigate}
			className={cn(
				'flex items-start gap-3 px-3 py-2.5 text-sm',
				interactive,
				leafActive && activeClass,
			)}
		>
			<MenuIcon
				name={item.icon}
				className={cn(
					'mt-0.5 size-4 shrink-0',
					!leafActive && 'text-muted-foreground',
				)}
			/>
			<ItemText item={item} />
		</MenuLink>
	);
}

function ItemText({ item }: { item: MenuItem }) {
	return (
		<span className="min-w-0 flex-1">
			<span className="block font-medium">{item.label}</span>
			{item.description && (
				<span className="line-clamp-2 text-xs opacity-75">
					{item.description}
				</span>
			)}
		</span>
	);
}
