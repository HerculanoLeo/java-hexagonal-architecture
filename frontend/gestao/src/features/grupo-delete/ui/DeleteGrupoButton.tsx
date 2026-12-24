import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Trash2 } from 'lucide-react';

import { deleteGrupo, grupoKeys } from '@/entities/grupo';
import type { Grupo } from '@/entities/grupo';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { toastError } from '@/shared/ui/error-panel';

export function DeleteGrupoButton({
	grupo,
}: {
	grupo: Pick<Grupo, 'id' | 'nome'>;
}) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const remove = useServerFn(deleteGrupo);

	const mutation = useMutation({
		mutationFn: () => remove({ data: { id: grupo.id } }),
		onSuccess: async () => {
			appToast.sucesso('Grupo excluído');
			setOpen(false);
			queryClient.removeQueries({ queryKey: grupoKeys.detail(grupo.id) });
			await queryClient.invalidateQueries({ queryKey: grupoKeys.lists() });
			await navigate({ to: '/administracao/acesso/grupos' });
		},
		onError: toastError,
	});

	return (
		<>
			<Button
				type="button"
				variant="delete"
				className="w-full sm:w-auto"
				onClick={() => setOpen(true)}
			>
				<Trash2 />
				Excluir
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Excluir grupo"
				description={`Tem certeza que deseja excluir o grupo "${grupo.nome}"? Esta ação não pode ser desfeita.`}
				confirmLabel="Excluir"
				confirmVariant="delete"
				pending={mutation.isPending}
				onConfirm={() => mutation.mutate()}
			/>
		</>
	);
}
