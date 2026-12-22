import type { ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';

import {
	createGrupo,
	grupoFormSchema,
	grupoKeys,
	updateGrupo,
} from '@/entities/grupo';
import type { Grupo, GrupoFormValues } from '@/entities/grupo';
import { filterAssignableRoles, roleLabel } from '@/entities/role';
import type { Role } from '@/entities/role';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import { useAppForm } from '@/shared/ui/form';

const LIST_ROUTE = '/administracao/acesso/grupos';

interface GrupoFormProps {
	roles: ReadonlyArray<Role>;
	/** Ausente → cadastro. */
	grupo?: Grupo;
	/** Ações extras (ex.: excluir) ao lado do "Salvar". */
	actions?: ReactNode;
}

export function GrupoForm({ roles, grupo, actions }: GrupoFormProps) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useServerFn(createGrupo);
	const update = useServerFn(updateGrupo);

	const options = filterAssignableRoles(roles).map((role) => ({
		value: role.nome,
		label: roleLabel(role),
		description:
			role.descricao && role.descricao !== role.nome ? role.nome : undefined,
	}));

	const defaultValues: GrupoFormValues = {
		nome: grupo?.nome ?? '',
		roles: grupo?.roles ?? [],
	};

	const form = useAppForm({
		defaultValues,
		validators: { onDynamic: grupoFormSchema },
		onSubmit: async ({ value }) => {
			if (grupo) {
				await update({ data: { id: grupo.id, data: value } });
				appToast.sucesso('Grupo atualizado');
			} else {
				await create({ data: value });
				appToast.sucesso('Grupo cadastrado');
			}
			await queryClient.invalidateQueries({ queryKey: grupoKeys.all });
			await navigate({ to: LIST_ROUTE });
		},
	});

	return (
		<form.AppForm>
			<form.Form className="space-y-6">
				<form.AppField name="nome">
					{(field) => (
						<field.TextField
							label="Nome"
							required
							autoComplete="off"
							className="max-w-xl"
						/>
					)}
				</form.AppField>
				<form.AppField name="roles">
					{(field) => (
						<field.CheckboxGroupField
							label="Permissões"
							required
							options={options}
							optionsClassName="grid gap-3 md:grid-cols-2"
						/>
					)}
				</form.AppField>
				<form.FormActions>
					<Button variant="back" asChild className="w-full sm:w-auto">
						<Link to={LIST_ROUTE}>Voltar</Link>
					</Button>
					<div className="flex flex-col gap-3 sm:ml-auto sm:flex-row">
						{actions}
						<form.SubmitButton>Salvar</form.SubmitButton>
					</div>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}
