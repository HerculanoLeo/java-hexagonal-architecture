import type { ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';

import type { Grupo } from '@/entities/grupo';
import {
	USUARIO_SEM_GRUPO_VALUE,
	createUsuario,
	grupoIdFormValue,
	toUsuarioCreateInput,
	toUsuarioUpdateInput,
	updateUsuario,
	usuarioCreateFormSchema,
	usuarioKeys,
	usuarioUpdateFormSchema,
} from '@/entities/usuario';
import type {
	UsuarioCreateFormValues,
	UsuarioDetalhe,
	UsuarioUpdateFormValues,
} from '@/entities/usuario';
import { appToast } from '@/shared/lib/toast';
import { ativoInativoStatus } from '@/shared/model/status';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { useAppForm } from '@/shared/ui/form';
import type { FieldOption } from '@/shared/ui/form';

const LIST_ROUTE = '/administracao/acesso/usuarios';

function grupoOptions(grupos: ReadonlyArray<Grupo>, main: boolean) {
	const options: Array<FieldOption> = grupos.map((grupo) => ({
		value: grupo.id,
		label: grupo.nome,
	}));
	return main
		? [{ value: USUARIO_SEM_GRUPO_VALUE, label: 'Sem grupo' }, ...options]
		: options;
}

function grupoDescription(main: boolean) {
	return main
		? 'Opcional para o usuário principal, que tem acesso total à plataforma.'
		: undefined;
}

function ReadOnlyField({
	id,
	label,
	value,
}: {
	id: string;
	label: string;
	value: string;
}) {
	return (
		<div className="space-y-2">
			<Label htmlFor={id}>{label}</Label>
			<Input id={id} value={value} readOnly disabled />
		</div>
	);
}

function BackButton() {
	return (
		<Button variant="back" asChild className="w-full sm:w-auto">
			<Link to={LIST_ROUTE}>Voltar</Link>
		</Button>
	);
}

const createDefaults: UsuarioCreateFormValues = {
	nome: '',
	email: '',
	grupoId: '',
	senha: '',
	main: false,
};

export function UsuarioCreateForm({
	grupos,
}: {
	grupos: ReadonlyArray<Grupo>;
}) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useServerFn(createUsuario);

	const form = useAppForm({
		defaultValues: createDefaults,
		validators: { onDynamic: usuarioCreateFormSchema },
		onSubmit: async ({ value }) => {
			await create({ data: toUsuarioCreateInput(value) });
			appToast.sucesso('Usuário cadastrado');
			await queryClient.invalidateQueries({ queryKey: usuarioKeys.lists() });
			await navigate({ to: LIST_ROUTE });
		},
	});

	return (
		<form.AppForm>
			<form.Form className="space-y-6">
				<div className="grid gap-6 md:grid-cols-2">
					<form.AppField name="nome">
						{(field) => (
							<field.TextField label="Nome" required autoComplete="off" />
						)}
					</form.AppField>
					<form.AppField name="email">
						{(field) => (
							<field.TextField
								label="E-mail"
								type="email"
								required
								autoComplete="off"
							/>
						)}
					</form.AppField>
					<form.AppField name="senha">
						{(field) => (
							<field.PasswordField
								label="Senha"
								autoComplete="new-password"
								description="Opcional. Se vazio, o usuário recebe um e-mail para definir a senha."
							/>
						)}
					</form.AppField>
					<form.Subscribe selector={(state) => state.values.main}>
						{(main) => (
							<form.AppField name="grupoId">
								{(field) => (
									<field.SelectField
										label="Grupo"
										required={!main}
										options={grupoOptions(grupos, main)}
										placeholder={
											main
												? 'Opcional para usuário principal'
												: 'Selecione um grupo'
										}
										description={grupoDescription(main)}
									/>
								)}
							</form.AppField>
						)}
					</form.Subscribe>
				</div>
				<form.AppField
					name="main"
					listeners={{
						onChange: ({ value }) => {
							if (
								!value &&
								form.getFieldValue('grupoId') === USUARIO_SEM_GRUPO_VALUE
							) {
								form.setFieldValue('grupoId', '');
							}
						},
					}}
				>
					{(field) => (
						<field.CheckboxField
							label="Usuário principal"
							description="O usuário principal tem acesso total à plataforma."
						/>
					)}
				</form.AppField>
				<form.FormActions>
					<BackButton />
					<form.SubmitButton>Salvar</form.SubmitButton>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}

interface UsuarioEditFormProps {
	usuario: UsuarioDetalhe;
	grupos: ReadonlyArray<Grupo>;
	/** Ações extras (redefinir senha, ativar/inativar) renderizadas ao lado do "Salvar". */
	actions?: ReactNode;
}

export function UsuarioEditForm({
	usuario,
	grupos,
	actions,
}: UsuarioEditFormProps) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const update = useServerFn(updateUsuario);

	const defaultValues: UsuarioUpdateFormValues = {
		nome: usuario.nome,
		grupoId: grupoIdFormValue(
			usuario.grupoAtual?.id ?? usuario.grupo?.id,
			usuario.main,
		),
		main: usuario.main,
	};

	const form = useAppForm({
		defaultValues,
		validators: { onDynamic: usuarioUpdateFormSchema },
		onSubmit: async ({ value }) => {
			await update({
				data: { id: usuario.id, data: toUsuarioUpdateInput(value) },
			});
			appToast.sucesso('Usuário atualizado');
			await queryClient.invalidateQueries({ queryKey: usuarioKeys.all });
			await navigate({ to: LIST_ROUTE });
		},
	});

	return (
		<form.AppForm>
			<form.Form className="space-y-6">
				<div className="grid gap-6 md:grid-cols-2">
					<form.AppField name="nome">
						{(field) => (
							<field.TextField label="Nome" required autoComplete="off" />
						)}
					</form.AppField>
					<ReadOnlyField id="email" label="E-mail" value={usuario.email} />
					<form.Subscribe selector={(state) => state.values.main}>
						{(main) => (
							<form.AppField name="grupoId">
								{(field) => (
									<field.SelectField
										label="Grupo"
										required={!main}
										options={grupoOptions(grupos, main)}
										placeholder={
											main
												? 'Opcional para usuário principal'
												: 'Selecione um grupo'
										}
										description={grupoDescription(main)}
									/>
								)}
							</form.AppField>
						)}
					</form.Subscribe>
					<ReadOnlyField
						id="status"
						label="Status"
						value={ativoInativoStatus[usuario.status].label}
					/>
				</div>
				<form.AppField
					name="main"
					listeners={{
						onChange: ({ value }) => {
							if (
								!value &&
								form.getFieldValue('grupoId') === USUARIO_SEM_GRUPO_VALUE
							) {
								form.setFieldValue('grupoId', '');
							}
						},
					}}
				>
					{(field) => (
						<field.CheckboxField
							label="Usuário principal"
							description="O usuário principal tem acesso total à plataforma."
						/>
					)}
				</form.AppField>
				<form.FormActions>
					<BackButton />
					<div className="flex flex-col gap-3 sm:ml-auto sm:flex-row">
						{actions}
						<form.SubmitButton>Salvar</form.SubmitButton>
					</div>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}
