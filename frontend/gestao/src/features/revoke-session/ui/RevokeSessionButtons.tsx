import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { LogOut } from 'lucide-react';

import {
	revokeAllSessions,
	revokeSession,
	sessionKeys,
} from '@/entities/session';
import type { SessaoAtiva, UsuarioOnline } from '@/entities/session';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { toastError } from '@/shared/ui/error-panel';

const SELF_WARNING =
	'Atenção: esta ação inclui sua sessão atual e você será desconectado.';

function useRevokeMutation<TInput>(
	mutationFn: (input: TInput) => Promise<{ self: boolean }>,
	success: string,
	onDone: () => void,
) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn,
		onSuccess: async ({ self }) => {
			onDone();
			if (self) {
				appToast.sucesso('Sessão encerrada');
				window.location.assign('/login');
				return;
			}
			appToast.sucesso(success);
			await queryClient.invalidateQueries({ queryKey: sessionKeys.online() });
		},
		onError: toastError,
	});
}

function describe(base: string, includesSelf: boolean) {
	return includesSelf ? (
		<>
			{base}
			<span className="mt-2 block font-medium text-destructive">
				{SELF_WARNING}
			</span>
		</>
	) : (
		base
	);
}

export function RevokeSessionButton({
	session,
	usuario,
	isCurrent,
}: {
	session: SessaoAtiva;
	usuario: Pick<UsuarioOnline, 'name'>;
	isCurrent: boolean;
}) {
	const [open, setOpen] = useState(false);
	const revoke = useServerFn(revokeSession);
	const mutation = useRevokeMutation(
		() => revoke({ data: { id: session.id } }),
		'Sessão revogada',
		() => setOpen(false),
	);

	return (
		<>
			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() => setOpen(true)}
			>
				<LogOut />
				Revogar{isCurrent && ' (sua sessão)'}
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Revogar sessão"
				description={describe(
					`Encerrar esta sessão de "${usuario.name}"? O dispositivo precisará fazer login novamente.`,
					isCurrent,
				)}
				confirmLabel="Revogar"
				confirmVariant="delete"
				pending={mutation.isPending}
				onConfirm={() => mutation.mutate(undefined)}
			/>
		</>
	);
}

export function RevokeAllSessionsButton({
	usuario,
	isCurrentUser,
}: {
	usuario: Pick<UsuarioOnline, 'subject' | 'name' | 'sessionCount'>;
	isCurrentUser: boolean;
}) {
	const [open, setOpen] = useState(false);
	const revokeAll = useServerFn(revokeAllSessions);
	const mutation = useRevokeMutation(
		() => revokeAll({ data: { subject: usuario.subject } }),
		'Sessões revogadas',
		() => setOpen(false),
	);

	return (
		<>
			<Button
				type="button"
				variant="delete"
				size="sm"
				onClick={() => setOpen(true)}
				aria-label={`Revogar todas as sessões de ${usuario.name}`}
			>
				<LogOut />
				Revogar todas
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Revogar todas as sessões"
				description={describe(
					`Encerrar as ${usuario.sessionCount} sessões de "${usuario.name}", inclusive no provedor de identidade?`,
					isCurrentUser,
				)}
				confirmLabel="Revogar todas"
				confirmVariant="delete"
				pending={mutation.isPending}
				onConfirm={() => mutation.mutate(undefined)}
			/>
		</>
	);
}
