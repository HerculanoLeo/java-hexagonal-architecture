import type { PropsWithChildren } from 'react';

import { cn } from '@/shared/lib/cn';
import { Label } from '@/shared/ui/label';

import { uniqueErrorMessages } from './field-errors';
import { clearServerError } from './map-server-errors';
import { useFieldContext } from './form-context';

export interface BaseFieldProps {
	label: string;
	required?: boolean;
	description?: string;
	disabled?: boolean;
	className?: string;
}

export interface FieldOption<TValue extends string = string> {
	value: TValue;
	label: string;
	description?: string;
}

/** Estado comum a todos os campos: erros, aria e `onChange` que limpa o erro do servidor. */
export function useFieldControl<TValue>() {
	const field = useFieldContext<TValue>();
	const meta = field.state.meta;
	const errors =
		meta.isTouched || meta.errorMap.onServer
			? uniqueErrorMessages(meta.errors)
			: [];
	const id = field.name;
	const invalid = errors.length > 0;

	return {
		field,
		id,
		errors,
		invalid,
		value: field.state.value,
		onChange(value: TValue) {
			if (meta.errorMap.onServer) {
				field.setMeta((prev) => clearServerError(prev) as typeof prev);
			}
			field.handleChange(value);
		},
		ariaProps(description?: string) {
			const describedBy = [
				description ? `${id}-description` : undefined,
				invalid ? `${id}-error` : undefined,
			]
				.filter(Boolean)
				.join(' ');
			return {
				'aria-invalid': invalid || undefined,
				'aria-describedby': describedBy || undefined,
			};
		},
	};
}

interface FieldLayoutProps extends PropsWithChildren {
	id: string;
	label: string;
	required?: boolean;
	description?: string;
	errors: Array<string>;
	className?: string;
	/** Rótulo renderizado pelo próprio controle (checkbox). */
	hideLabel?: boolean;
}

export function FieldLayout({
	id,
	label,
	required,
	description,
	errors,
	className,
	hideLabel,
	children,
}: FieldLayoutProps) {
	return (
		<div className={cn('flex flex-col gap-2', className)}>
			{!hideLabel && (
				<Label htmlFor={id}>
					{label}
					{required && (
						<span aria-hidden className="ml-1 text-destructive">
							*
						</span>
					)}
				</Label>
			)}
			{children}
			{description && (
				<p id={`${id}-description`} className="text-sm text-muted-foreground">
					{description}
				</p>
			)}
			{errors.length > 0 && (
				<div id={`${id}-error`} role="alert" className="space-y-1">
					{errors.map((message) => (
						<p key={message} className="text-sm font-medium text-destructive">
							{message}
						</p>
					))}
				</div>
			)}
		</div>
	);
}
