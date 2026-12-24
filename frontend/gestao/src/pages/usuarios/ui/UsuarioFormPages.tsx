import { getRouteApi } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';

import { gruposQueryOptions } from '@/entities/grupo';
import { usuarioQueryOptions } from '@/entities/usuario';
import { viewerProfileQueryOptions } from '@/entities/viewer';
import { UsuarioCreateForm, UsuarioEditForm } from '@/features/usuario-editor';
import { UsuarioStatusActions } from '@/features/usuario-status';
import { ContentLayout } from '@/widgets/content-layout';
import { Card, CardContent } from '@/shared/ui/card';

import { usuariosBreadcrumbs } from './breadcrumbs';

const editRoute = getRouteApi(
	'/_auth/administracao/acesso/usuarios/$usuarioId',
);

export function UsuarioNovoPage() {
	const { data: grupos } = useSuspenseQuery(gruposQueryOptions());
	return (
		<ContentLayout
			breadcrumbs={[...usuariosBreadcrumbs, { label: 'Novo' }]}
			title="Novo Usuário"
			description="Se a senha não for informada, o usuário recebe um e-mail para definir o primeiro acesso."
		>
			<Card>
				<CardContent className="pt-6">
					<UsuarioCreateForm grupos={grupos} />
				</CardContent>
			</Card>
		</ContentLayout>
	);
}

export function UsuarioEditarPage() {
	const { usuarioId } = editRoute.useParams();
	const { data: usuario } = useSuspenseQuery(usuarioQueryOptions(usuarioId));
	const { data: grupos } = useSuspenseQuery(gruposQueryOptions());
	const { data: viewer } = useQuery(viewerProfileQueryOptions());

	return (
		<ContentLayout
			breadcrumbs={[...usuariosBreadcrumbs, { label: usuario.nome }]}
			title="Editar Usuário"
			description="Atualize os dados cadastrais e o status do usuário."
		>
			<Card>
				<CardContent className="pt-6">
					<UsuarioEditForm
						key={`${usuario.id}-${usuario.status}`}
						usuario={usuario}
						grupos={grupos}
						actions={
							<UsuarioStatusActions usuario={usuario} viewerId={viewer?.id} />
						}
					/>
				</CardContent>
			</Card>
		</ContentLayout>
	);
}
