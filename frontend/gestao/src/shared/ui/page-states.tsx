import type { ReactNode } from 'react';
import { Inbox, Loader2 } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

export function Spinner({
	className,
	label = 'Carregando...',
}: {
	className?: string;
	label?: string;
}) {
	return (
		<div
			role="status"
			aria-live="polite"
			className={cn(
				'flex items-center justify-center gap-2 p-8 text-muted-foreground',
				className,
			)}
		>
			<Loader2 className="size-5 animate-spin" aria-hidden />
			<span className="text-sm">{label}</span>
		</div>
	);
}

export function EmptyState({
	title = 'Nenhum registro encontrado.',
	description,
	action,
	className,
}: {
	title?: string;
	description?: string;
	action?: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				'flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center text-muted-foreground',
				className,
			)}
		>
			<Inbox className="size-8" aria-hidden />
			<p className="font-medium text-foreground">{title}</p>
			{description && <p className="text-sm">{description}</p>}
			{action}
		</div>
	);
}
