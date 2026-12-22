import { useState } from 'react';
import type { ComponentProps } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Ban, CheckCircle2, KeyRound } from 'lucide-react';

import {
	ativarUsuario,
	inativarUsuario,
	resetSenhaUsuario,
	usuarioKeys,
} from '@/entities/usuario';
import type { Usuario } from '@/entities/usuario';
import { toastError } from '@/shared/ui/error-panel';
import { appToast } from '@/shared/lib/toast';
import type { ValueOf } from '@/shared/lib/types';
import { Status } from '@/shared/model/status';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

const UsuarioStatusAction = {
	RESET_SENHA: 'reset',
	INATIVAR: 'inativar',
	ATIVAR: 'ativar',
} as const;
type UsuarioStatusAction = ValueOf<typeof UsuarioStatusAction>;

interface ActionConfig {
	title: string;
	description: (nome: string) => string;
	confirmLabel: string;
	confirmVariant: ComponentProps<typeof ConfirmDialog>['confirmVariant'];
	success: string;
}

const config: Record<UsuarioStatusAction, ActionConfig> = {
	[UsuarioStatusAction.RESET_SENHA]: {
		title: 'Redefinir senha',
		description: (nome) =>
			`Enviar para "${nome}" um e-mail de redefinição de senha?`,
		confirmLabel: 'Enviar',
		confirmVariant: 'default',
		success: 'Redefinição de senha enviada',
	},
	[UsuarioStatusAction.INATIVAR]: {
		title: 'Inativar usuário',
		description: (nome) =>
			`Tem certeza que deseja inativar "${nome}"? O acesso à plataforma será bloqueado.`,
		confirmLabel: 'Inativar',
		confirmVariant: 'delete',
		success: 'Usuário inativado',
	},
	[UsuarioStatusAction.ATIVAR]: {
		title: 'Ativar usuário',
		description: (nome) => `Tem certeza que deseja ativar "${nome}"?`,
		confirmLabel: 'Ativar',
		confirmVariant: 'activate',
		success: 'Usuário ativado',
	},
};

/** Redefinir senha / ativar / inativar com confirmação. Não renderiza nada para o próprio usuário. */
export function UsuarioStatusActions({
	usuario,
	viewerId,
}: {
	usuario: Pick<Usuario, 'id' | 'nome' | 'status'>;
	viewerId: string | undefined;
}) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const [pending, setPending] = useState<UsuarioStatusAction | null>(null);
	const reset = useServerFn(resetSenhaUsuario);
	const ativar = useServerFn(ativarUsuario);
	const inativar = useServerFn(inativarUsuario);

	const mutation = useMutation({
		mutationFn: (action: UsuarioStatusAction) => {
			const input = { data: { id: usuario.id } };
			if (action === UsuarioStatusAction.RESET_SENHA) return reset(input);
			if (action === UsuarioStatusAction.ATIVAR) return ativar(input);
			return inativar(input);
		},
		onSuccess: async (_data, action) => {
			appToast.sucesso(config[action].success);
			setPending(null);
			if (action !== UsuarioStatusAction.RESET_SENHA) {
				await queryClient.invalidateQueries({ queryKey: usuarioKeys.all });
				await router.invalidate();
			}
		},
		onError: toastError,
	});

	if (usuario.id === viewerId) return null;

	const current = pending ? config[pending] : null;

	return (
		<>
			<Button
				type="button"
				variant="outline"
				className="w-full sm:w-auto"
				onClick={() => setPending(UsuarioStatusAction.RESET_SENHA)}
			>
				<KeyRound />
				Redefinir senha
			</Button>
			{usuario.status === Status.ATIVO ? (
				<Button
					type="button"
					variant="delete"
					className="w-full sm:w-auto"
					onClick={() => setPending(UsuarioStatusAction.INATIVAR)}
				>
					<Ban />
					Inativar
				</Button>
			) : (
				<Button
					type="button"
					variant="activate"
					className="w-full sm:w-auto"
					onClick={() => setPending(UsuarioStatusAction.ATIVAR)}
				>
					<CheckCircle2 />
					Ativar
				</Button>
			)}
			<ConfirmDialog
				open={current !== null}
				onOpenChange={(open) => !open && setPending(null)}
				title={current?.title ?? ''}
				description={current?.description(usuario.nome) ?? ''}
				confirmLabel={current?.confirmLabel ?? ''}
				confirmVariant={current?.confirmVariant}
				pending={mutation.isPending}
				onConfirm={() => pending && mutation.mutate(pending)}
			/>
		</>
	);
}
