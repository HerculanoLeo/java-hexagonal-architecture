import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { LogOut, UserRound } from 'lucide-react';

import { LogoutDialog } from '@/features/logout';
import { getInitials } from '@/shared/lib/format';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

interface AppUserMenuProps {
	name: string;
	grupo?: string | null;
}

export function AppUserMenu({ name, grupo }: AppUserMenuProps) {
	const [logoutOpen, setLogoutOpen] = useState(false);

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger
					className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					aria-label="Abrir menu do usuário"
				>
					<span
						aria-hidden
						className="flex size-10 items-center justify-center rounded-full bg-black/10 text-sm font-semibold text-shell-muted"
					>
						{getInitials(name)}
					</span>
					<span className="hidden leading-tight sm:block">
						<span className="block text-sm font-semibold">{name}</span>
						<span className="block text-xs text-shell-muted">
							{grupo ?? 'Sem grupo'}
						</span>
					</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="end"
					sideOffset={10}
					className="min-w-48 rounded-xl"
				>
					<DropdownMenuItem asChild>
						<Link to="/me" className="cursor-pointer">
							<UserRound />
							Meu Perfil
						</Link>
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						className="cursor-pointer font-medium"
						onSelect={() => setLogoutOpen(true)}
					>
						<LogOut />
						Sair
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
		</>
	);
}
