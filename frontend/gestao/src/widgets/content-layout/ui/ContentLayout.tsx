import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

export interface Breadcrumb {
	label: string;
	to?: LinkProps['to'];
}

interface ContentLayoutProps extends PropsWithChildren {
	breadcrumbs?: Array<Breadcrumb>;
	title?: string;
	description?: string;
	actions?: ReactNode;
	maxWidth?: 'default' | 'full';
}

/** Moldura de página dentro do shell: breadcrumbs, título, ações. */
export function ContentLayout({
	breadcrumbs = [],
	title,
	description,
	actions,
	maxWidth = 'default',
	children,
}: ContentLayoutProps) {
	return (
		<div
			className={cn(
				'mx-auto w-full space-y-6',
				maxWidth === 'default' && 'max-w-7xl',
			)}
		>
			{breadcrumbs.length > 0 && (
				<nav aria-label="Breadcrumb">
					<ol className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
						{breadcrumbs.map((item, index) => {
							const last = index === breadcrumbs.length - 1;
							return (
								<li
									key={`${item.label}-${index}`}
									className="flex min-w-0 items-center gap-2"
								>
									{item.to && !last ? (
										<Link
											to={item.to}
											className="truncate text-muted-foreground transition-colors hover:text-foreground"
										>
											{item.label}
										</Link>
									) : (
										<span
											aria-current={last ? 'page' : undefined}
											className={cn(
												'truncate',
												last
													? 'font-medium text-foreground'
													: 'text-muted-foreground',
											)}
										>
											{item.label}
										</span>
									)}
									{!last && (
										<ChevronRight
											className="size-4 shrink-0 text-muted-foreground/70"
											aria-hidden
										/>
									)}
								</li>
							);
						})}
					</ol>
				</nav>
			)}
			{(title || actions) && (
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div className="space-y-1">
						{title && (
							<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
						)}
						{description && (
							<p className="text-sm text-muted-foreground">{description}</p>
						)}
					</div>
					{actions && <div className="flex flex-wrap gap-2">{actions}</div>}
				</div>
			)}
			{children}
		</div>
	);
}
