import type { ComponentProps, PropsWithChildren } from 'react';
import { Loader2 } from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';

import { useFormContext } from './form-context';

export function SubmitButton({
	children,
	disabled,
	variant = 'save',
	className,
	...props
}: ComponentProps<typeof Button>) {
	const form = useFormContext();
	return (
		<form.Subscribe selector={(state) => state.isSubmitting}>
			{(isSubmitting) => (
				<Button
					type="submit"
					variant={variant}
					disabled={isSubmitting || disabled}
					aria-busy={isSubmitting || undefined}
					className={cn('w-full sm:w-auto', className)}
					{...props}
				>
					{isSubmitting && <Loader2 className="animate-spin" />}
					{children}
				</Button>
			)}
		</form.Subscribe>
	);
}

export function FormActions({
	children,
	className,
}: PropsWithChildren<{ className?: string }>) {
	return (
		<div
			className={cn(
				'flex w-full flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-end',
				className,
			)}
		>
			{children}
		</div>
	);
}

/** `<form>` que delega ao `form.handleSubmit()` do contexto. */
export function Form({
	children,
	className,
	...props
}: Omit<ComponentProps<'form'>, 'onSubmit'>) {
	const form = useFormContext();
	return (
		<form
			noValidate
			className={className}
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				void form.handleSubmit();
			}}
			{...props}
		>
			{children}
		</form>
	);
}
