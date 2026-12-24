import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';
import type { ComponentProps, ReactNode } from 'react';

import type { MenuItem } from '@/entities/menu';

interface MenuLinkProps extends Omit<ComponentProps<'a'>, 'href' | 'children'> {
	item: MenuItem;
	active: boolean;
	children: ReactNode;
}

/** Item navegável: rota interna com `Link` (preload por intenção) ou URL externa em nova aba. */
export function MenuLink({ item, active, children, ...props }: MenuLinkProps) {
	if (item.externalUrl) {
		return (
			<a href={item.externalUrl} target="_blank" rel="noreferrer" {...props}>
				{children}
			</a>
		);
	}
	return (
		<Link
			// Rotas do menu vêm do banco; o tipo do router só conhece as rotas do código.
			to={item.route as LinkProps['to']}
			aria-current={active ? 'page' : undefined}
			{...props}
		>
			{children}
		</Link>
	);
}
