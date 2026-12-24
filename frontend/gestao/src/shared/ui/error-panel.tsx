import { Link, isRedirect, useRouter } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { AlertTriangle, RotateCcw, ShieldAlert } from 'lucide-react';

import { isApiHttpError, isApiStatus } from '@/shared/api/api-error';
import { appToast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/ui/card';

export function describeError(error: unknown) {
	if (isApiHttpError(error)) {
		if (error.status === 403) {
			return {
				title: 'Acesso negado',
				message: 'Você não tem permissão para executar esta ação.',
				uid: error.payload.uid,
				forbidden: true,
			};
		}
		if (error.status === 404) {
			return {
				title: 'Registro não encontrado',
				message: error.userMessage ?? 'O registro solicitado não existe.',
				uid: error.payload.uid,
				forbidden: false,
			};
		}
		return {
			title: 'Algo deu errado',
			message:
				error.status >= 500
					? (error.userMessage ?? 'O serviço está indisponível no momento.')
					: (error.userMessage ?? 'Não foi possível concluir a operação.'),
			uid: error.payload.uid,
			forbidden: false,
		};
	}
	return {
		title: 'Algo deu errado',
		message: 'Ocorreu um erro inesperado. Tente novamente.',
		uid: undefined,
		forbidden: false,
	};
}

/** Toast de falha para ações fora de formulário. Redirect/401 já são tratados globalmente. */
export function toastError(error: unknown) {
	if (isRedirect(error) || isApiStatus(error, 401)) return;
	const { title, message } = describeError(error);
	appToast.falha({ title, description: message });
}

/** Painel de erro de rota (errorComponent); "Tentar novamente" refaz os loaders. */
export function ErrorPanel({ error, reset }: ErrorComponentProps) {
	const router = useRouter();
	const queryReset = useQueryErrorResetBoundary();
	const { title, message, uid, forbidden } = describeError(error);
	const Icon = forbidden ? ShieldAlert : AlertTriangle;

	return (
		<Card role="alert" className="mx-auto w-full max-w-lg text-center">
			<CardHeader className="items-center">
				<Icon className="mx-auto size-10 text-destructive" aria-hidden />
				<CardTitle className="text-xl">{title}</CardTitle>
				<CardDescription>{message}</CardDescription>
			</CardHeader>
			{uid && (
				<CardContent>
					<p className="text-xs text-muted-foreground">
						Código para suporte: <code className="font-mono">{uid}</code>
					</p>
				</CardContent>
			)}
			<CardFooter className="flex flex-col gap-2 sm:flex-row sm:justify-center">
				{!forbidden && (
					<Button
						type="button"
						onClick={() => {
							queryReset.reset();
							reset();
							void router.invalidate();
						}}
					>
						<RotateCcw />
						Tentar novamente
					</Button>
				)}
				<Button variant="outline" asChild>
					<Link to="/">Ir para o início</Link>
				</Button>
			</CardFooter>
		</Card>
	);
}
