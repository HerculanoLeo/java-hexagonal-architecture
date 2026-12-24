import {cn} from '@/shared/lib/cn';
import type {ValueOf} from '@/shared/lib/types';

export const StatusVariant = {
	SUCCESS: 'success',
	WARNING: 'warning',
	DANGER: 'danger',
	INFO: 'info',
	MUTED: 'muted',
} as const;
export type StatusVariant = ValueOf<typeof StatusVariant>;

export interface StatusDefinitionItem {
	label: string;
	variant?: StatusVariant;
	className?: string;
}

export type StatusDefinition<TStatus extends string = string> = Record<
	TStatus,
	StatusDefinitionItem
>;

const variantClassNames: Record<StatusVariant, string> = {
	[StatusVariant.DANGER]:
		'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
	[StatusVariant.INFO]:
		'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
	[StatusVariant.MUTED]: 'bg-muted text-muted-foreground',
	[StatusVariant.SUCCESS]:
		'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
	[StatusVariant.WARNING]:
		'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
};

export function defineStatusMap<TStatus extends string>(
	definition: StatusDefinition<TStatus>,
) {
	return definition;
}

export function statusClassName(item: StatusDefinitionItem) {
	return cn(
		variantClassNames[item.variant ?? StatusVariant.MUTED],
		item.className,
	);
}

interface StatusBadgeProps<TStatus extends string> {
	status: TStatus;
	definition: StatusDefinition<TStatus>;
	className?: string;
}

export function StatusBadge<TStatus extends string>({
	status,
	definition,
	className,
}: StatusBadgeProps<TStatus>) {
	const item = definition[status] as StatusDefinitionItem | undefined;
	if (!item) return <span className={className}>{status}</span>;

	return (
		<span
			className={cn(
				'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
				statusClassName(item),
				className,
			)}
		>
			{item.label}
		</span>
	);
}
