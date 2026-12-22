import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';

import { trocarSenha, trocarSenhaSchema } from '@/entities/viewer';
import type { TrocarSenhaInput } from '@/entities/viewer';
import { submitLogout } from '@/shared/auth';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import { useAppForm } from '@/shared/ui/form';

const defaultValues: TrocarSenhaInput = {
	senhaAtual: '',
	novaSenha: '',
	confirmacaoSenha: '',
};

export function TrocarSenhaForm() {
	const change = useServerFn(trocarSenha);

	const form = useAppForm({
		defaultValues,
		validators: { onDynamic: trocarSenhaSchema },
		onSubmit: async ({ value }) => {
			await change({ data: value });
			appToast.sucesso({
				title: 'Senha alterada',
				description: 'Faça login novamente com a nova senha.',
			});
			submitLogout();
		},
	});

	return (
		<form.AppForm>
			<form.Form className="max-w-xl space-y-6">
				<form.AppField name="senhaAtual">
					{(field) => (
						<field.PasswordField
							label="Senha atual"
							required
							autoComplete="current-password"
						/>
					)}
				</form.AppField>
				<form.AppField name="novaSenha">
					{(field) => (
						<field.PasswordField
							label="Nova senha"
							required
							autoComplete="new-password"
						/>
					)}
				</form.AppField>
				<form.AppField name="confirmacaoSenha">
					{(field) => (
						<field.PasswordField
							label="Confirmação da nova senha"
							required
							autoComplete="new-password"
						/>
					)}
				</form.AppField>
				<form.FormActions>
					<Button variant="back" asChild className="w-full sm:w-auto">
						<Link to="/me">Voltar</Link>
					</Button>
					<form.SubmitButton>Alterar senha</form.SubmitButton>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}
