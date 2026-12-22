import { useLocation } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';

import { MenuIcon, containsActiveRoute, isRouteActive } from '@/entities/menu';
import type { MenuItem } from '@/entities/menu';
import { cn } from '@/shared/lib/cn';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

import { MenuLink } from './MenuLink';
import {
	submenuActive,
	submenuInteractive,
	triggerActive,
	triggerInteractive,
} from './menu-styles';

/** Menubar horizontal (layout `hybrid`, desktop). */
export function AppMenuBar({ menus }: { menus: Array<MenuItem> }) {
	const pathname = useLocation({ select: (location) => location.pathname });

	return (
		<nav
			aria-label="Menu principal"
			className="shell-gradient flex h-12 items-center border-b border-white/10 px-4 shadow-sm sm:px-6"
		>
			<ul className="flex h-full items-center gap-1">
				{menus.map((menu) => {
					const active = containsActiveRoute(menu, pathname);
					return (
						<li key={menu.id}>
							<DropdownMenu>
								<DropdownMenuTrigger
									className={cn(
										'group inline-flex h-9 cursor-pointer items-center gap-2 px-3 text-sm font-medium',
										triggerInteractive,
										active && triggerActive,
									)}
								>
									<MenuIcon
										name={menu.icon}
										className={cn('size-4', !active && 'text-shell-muted')}
									/>
									{menu.label}
									<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="start"
									sideOffset={8}
									collisionPadding={16}
									className="w-80 rounded-xl p-2 shadow-lg"
								>
									{menu.items.map((item) => (
										<MenuBarItem
											key={item.id}
											item={item}
											pathname={pathname}
										/>
									))}
								</DropdownMenuContent>
							</DropdownMenu>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

function MenuBarItem({ item, pathname }: { item: MenuItem; pathname: string }) {
	const active = containsActiveRoute(item, pathname);

	if (item.items.length) {
		return (
			<DropdownMenuSub>
				<DropdownMenuSubTrigger
					className={cn('p-3', submenuInteractive, active && submenuActive)}
				>
					<ItemContent item={item} active={active} />
				</DropdownMenuSubTrigger>
				<DropdownMenuSubContent
					sideOffset={10}
					collisionPadding={16}
					className="w-80 rounded-xl p-2 shadow-lg"
				>
					{item.items.map((child) => (
						<MenuBarItem key={child.id} item={child} pathname={pathname} />
					))}
				</DropdownMenuSubContent>
			</DropdownMenuSub>
		);
	}

	const leafActive = isRouteActive(pathname, item.route);
	return (
		<DropdownMenuItem
			asChild
			className={cn('p-0', submenuInteractive, leafActive && submenuActive)}
		>
			<MenuLink
				item={item}
				active={leafActive}
				className="flex w-full rounded-lg p-3"
			>
				<ItemContent item={item} active={leafActive} />
			</MenuLink>
		</DropdownMenuItem>
	);
}

function ItemContent({ item, active }: { item: MenuItem; active: boolean }) {
	return (
		<span className="flex min-w-0 items-start gap-3">
			<span
				className={cn(
					'flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/60 text-muted-foreground',
					active &&
						'border-transparent bg-(--menu-submenu-active-bg) text-(--menu-submenu-active-foreground)',
				)}
			>
				<MenuIcon name={item.icon} className="size-4" />
			</span>
			<span className="min-w-0 space-y-1">
				<span
					className={cn(
						'block truncate text-sm font-semibold',
						active
							? 'text-(--menu-submenu-active-foreground)'
							: 'text-foreground',
					)}
				>
					{item.label}
				</span>
				{item.description && (
					<span className="line-clamp-2 text-sm leading-snug text-muted-foreground">
						{item.description}
					</span>
				)}
			</span>
		</span>
	);
}
