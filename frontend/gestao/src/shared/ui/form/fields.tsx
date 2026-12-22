import { useState } from 'react';
import type { ComponentProps } from 'react';
import { CalendarIcon, Eye, EyeOff } from 'lucide-react';
import { format, isValid, parse } from 'date-fns';
import { ptBR } from 'react-day-picker/locale';

import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Calendar } from '@/shared/ui/calendar';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';

import { FieldLayout, useFieldControl } from './field-layout';
import type { BaseFieldProps, FieldOption } from './field-layout';

type InputProps = Omit<
	ComponentProps<typeof Input>,
	'name' | 'value' | 'onChange' | 'onBlur' | 'id' | 'type'
>;

export function TextField({
	label,
	required,
	description,
	disabled,
	className,
	type = 'text',
	...inputProps
}: BaseFieldProps & InputProps & { type?: 'text' | 'email' | 'search' }) {
	const control = useFieldControl<string>();
	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
		>
			<Input
				id={control.id}
				name={control.id}
				type={type}
				value={control.value}
				onChange={(event) => control.onChange(event.target.value)}
				onBlur={control.field.handleBlur}
				disabled={disabled}
				aria-required={required || undefined}
				{...control.ariaProps(description)}
				{...inputProps}
			/>
		</FieldLayout>
	);
}

export function PasswordField({
	label,
	required,
	description,
	disabled,
	className,
	...inputProps
}: BaseFieldProps & InputProps) {
	const control = useFieldControl<string>();
	const [visible, setVisible] = useState(false);
	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
		>
			<div className="relative">
				<Input
					id={control.id}
					name={control.id}
					type={visible ? 'text' : 'password'}
					value={control.value}
					onChange={(event) => control.onChange(event.target.value)}
					onBlur={control.field.handleBlur}
					disabled={disabled}
					className="pr-10"
					aria-required={required || undefined}
					{...control.ariaProps(description)}
					{...inputProps}
				/>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					className="absolute top-1/2 right-1 -translate-y-1/2"
					onClick={() => setVisible((v) => !v)}
					aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
					aria-pressed={visible}
				>
					{visible ? <EyeOff /> : <Eye />}
				</Button>
			</div>
		</FieldLayout>
	);
}

export function SelectField<TValue extends string = string>({
	label,
	required,
	description,
	disabled,
	className,
	options,
	placeholder = 'Selecione...',
	onValueChange,
}: BaseFieldProps & {
	options: ReadonlyArray<FieldOption<TValue>>;
	placeholder?: string;
	onValueChange?: (value: TValue) => void;
}) {
	const control = useFieldControl<TValue | ''>();
	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
		>
			<Select
				name={control.id}
				value={control.value}
				onValueChange={(value) => {
					control.onChange(value as TValue);
					onValueChange?.(value as TValue);
				}}
				disabled={disabled}
			>
				<SelectTrigger
					id={control.id}
					className="w-full"
					onBlur={control.field.handleBlur}
					{...control.ariaProps(description)}
				>
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
				<SelectContent>
					{options.map((option) => (
						<SelectItem key={option.value} value={option.value}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</FieldLayout>
	);
}

export function CheckboxField({
	label,
	description,
	disabled,
	className,
}: BaseFieldProps) {
	const control = useFieldControl<boolean>();
	return (
		<FieldLayout
			id={control.id}
			label={label}
			description={description}
			errors={control.errors}
			className={className}
			hideLabel
		>
			<div className="flex items-center gap-3">
				<Checkbox
					id={control.id}
					checked={control.value}
					onCheckedChange={(checked) => control.onChange(checked === true)}
					onBlur={control.field.handleBlur}
					disabled={disabled}
					{...control.ariaProps(description)}
				/>
				<Label htmlFor={control.id} className="font-normal">
					{label}
				</Label>
			</div>
		</FieldLayout>
	);
}

export function CheckboxGroupField({
	label,
	required,
	description,
	disabled,
	className,
	options,
	optionsClassName,
}: BaseFieldProps & {
	options: ReadonlyArray<FieldOption>;
	optionsClassName?: string;
}) {
	const control = useFieldControl<Array<string>>();
	const selected = control.value;

	function toggle(value: string, checked: boolean) {
		control.onChange(
			checked
				? [...selected, value]
				: selected.filter((item) => item !== value),
		);
		control.field.handleBlur();
	}

	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
			hideLabel
		>
			<fieldset {...control.ariaProps(description)}>
				<legend className="mb-2 text-sm leading-none font-medium">
					{label}
					{required && (
						<span aria-hidden className="ml-1 text-destructive">
							*
						</span>
					)}
				</legend>
				<div
					className={cn(
						'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3',
						optionsClassName,
					)}
				>
					{options.map((option) => {
						const optionId = `${control.id}-${option.value}`;
						return (
							<div
								key={option.value}
								className="flex items-start gap-3 rounded-md border p-3"
							>
								<Checkbox
									id={optionId}
									checked={selected.includes(option.value)}
									onCheckedChange={(checked) =>
										toggle(option.value, checked === true)
									}
									disabled={disabled}
								/>
								<Label
									htmlFor={optionId}
									className="flex cursor-pointer flex-col items-start gap-1 leading-snug font-normal"
								>
									{option.label}
									{option.description && (
										<span className="text-xs text-muted-foreground">
											{option.description}
										</span>
									)}
								</Label>
							</div>
						);
					})}
				</div>
			</fieldset>
		</FieldLayout>
	);
}

const ISO_DATE = 'yyyy-MM-dd';

/** Valor no form: `yyyy-MM-dd` (string vazia = sem data). Exibição: `dd/MM/yyyy`. */
export function DateField({
	label,
	required,
	description,
	disabled,
	className,
	placeholder = 'Selecione uma data',
}: BaseFieldProps & { placeholder?: string }) {
	const control = useFieldControl<string>();
	const [open, setOpen] = useState(false);
	const parsed = control.value
		? parse(control.value, ISO_DATE, new Date())
		: undefined;
	const selected = parsed && isValid(parsed) ? parsed : undefined;

	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
		>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						id={control.id}
						type="button"
						variant="outline"
						disabled={disabled}
						onBlur={control.field.handleBlur}
						className={cn(
							'w-full justify-start text-left font-normal',
							!selected && 'text-muted-foreground',
						)}
						{...control.ariaProps(description)}
					>
						<CalendarIcon />
						{selected ? format(selected, 'dd/MM/yyyy') : placeholder}
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-auto p-0" align="start">
					<Calendar
						mode="single"
						locale={ptBR}
						selected={selected}
						onSelect={(date) => {
							control.onChange(date ? format(date, ISO_DATE) : '');
							setOpen(false);
						}}
					/>
					{selected && (
						<div className="border-t p-2">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="w-full"
								onClick={() => {
									control.onChange('');
									setOpen(false);
								}}
							>
								Limpar
							</Button>
						</div>
					)}
				</PopoverContent>
			</Popover>
		</FieldLayout>
	);
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function normalizeHexColor(value: string) {
	const trimmed = value.trim();
	return /^[0-9a-f]{6}$/i.test(trimmed) ? `#${trimmed}` : trimmed;
}

export function ColorField({
	label,
	required,
	description,
	disabled,
	className,
}: BaseFieldProps) {
	const control = useFieldControl<string>();
	const pickerValue = HEX_COLOR.test(control.value) ? control.value : '#000000';
	return (
		<FieldLayout
			id={control.id}
			label={label}
			required={required}
			description={description}
			errors={control.errors}
			className={className}
		>
			<div className="flex items-center gap-3">
				<Input
					type="color"
					value={pickerValue}
					onChange={(event) => control.onChange(event.target.value)}
					onBlur={control.field.handleBlur}
					disabled={disabled}
					className="h-9 w-14 shrink-0 cursor-pointer p-1"
					aria-label={`${label} (seletor)`}
					tabIndex={-1}
				/>
				<Input
					id={control.id}
					name={control.id}
					value={control.value}
					onChange={(event) =>
						control.onChange(normalizeHexColor(event.target.value))
					}
					onBlur={control.field.handleBlur}
					disabled={disabled}
					placeholder="#RRGGBB"
					className="font-mono"
					{...control.ariaProps(description)}
				/>
			</div>
		</FieldLayout>
	);
}
