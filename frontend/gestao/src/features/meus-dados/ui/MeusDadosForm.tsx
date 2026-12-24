import { Link, useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';

import {
	meusDadosSchema,
	updateMeusDados,
	viewerKeys,
} from '@/entities/viewer';
import type { MeusDadosInput, ViewerProfile } from '@/entities/viewer';
import { ativoInativoStatus } from '@/shared/model/status';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { useAppForm } from '@/shared/ui/form';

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

export function MeusDadosForm({ profile }: { profile: ViewerProfile }) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const update = useServerFn(updateMeusDados);

	const defaultValues: MeusDadosInput = { nome: profile.nome };
	const form = useAppForm({
		defaultValues,
		validators: { onDynamic: meusDadosSchema },
		onSubmit: async ({ value }) => {
			await update({ data: value });
			appToast.sucesso('Dados atualizados');
			await queryClient.invalidateQueries({ queryKey: viewerKeys.all });
			await router.invalidate();
		},
	});

	return (
		<form.AppForm>
			<form.Form className="space-y-6">
				<div className="grid gap-6 md:grid-cols-2">
					<form.AppField name="nome">
						{(field) => (
							<field.TextField label="Nome" required autoComplete="name" />
						)}
					</form.AppField>
					<ReadOnlyField
						id="email"
						label="E-mail"
						value={profile.email ?? ''}
					/>
					<ReadOnlyField
						id="grupo"
						label="Grupo"
						value={profile.grupo?.nome ?? 'Sem grupo'}
					/>
					<ReadOnlyField
						id="status"
						label="Status"
						value={ativoInativoStatus[profile.status].label}
					/>
				</div>
				<form.FormActions>
					<Button variant="back" asChild className="w-full sm:w-auto">
						<Link to="/me">Voltar</Link>
					</Button>
					<form.SubmitButton>Salvar</form.SubmitButton>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}
