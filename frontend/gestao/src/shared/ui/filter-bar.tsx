import type { ComponentProps, PropsWithChildren } from 'react';
import { Eraser, Search } from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';

interface FilterBarProps extends PropsWithChildren {
	onSubmit: () => void;
	onClear: () => void;
	className?: string;
	label?: string;
}

/** Barra de filtros de listagem: campos + "Buscar" / "Limpar". */
export function FilterBar({
	onSubmit,
	onClear,
	className,
	label = 'Filtros',
	children,
}: FilterBarProps) {
	return (
		<form
			role="search"
			aria-label={label}
			noValidate
			className={cn('rounded-lg border bg-card p-4', className)}
			onSubmit={(event) => {
				event.preventDefault();
				onSubmit();
			}}
		>
			<div className="grid items-end gap-4 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
				{children}
				<div className="flex gap-2">
					<Button type="submit" className="flex-1 md:flex-none">
						<Search />
						Buscar
					</Button>
					<FilterClearButton onClick={onClear} />
				</div>
			</div>
		</form>
	);
}

function FilterClearButton(
	props: Omit<ComponentProps<typeof Button>, 'type' | 'variant'>,
) {
	return (
		<Button
			type="button"
			variant="outline"
			className="flex-1 md:flex-none"
			{...props}
		>
			<Eraser />
			Limpar
		</Button>
	);
}
