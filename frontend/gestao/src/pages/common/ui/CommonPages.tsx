import { Link } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';

import { AuthLayout } from '@/widgets/auth-layout';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { ErrorPanel, describeError } from '@/shared/ui/error-panel';
import { Spinner } from '@/shared/ui/page-states';

export function ErrorPage(props: ErrorComponentProps) {
	const { title } = describeError(props.error);
	return (
		<AuthLayout title={title}>
			<ErrorPanel {...props} />
		</AuthLayout>
	);
}

export function NotFoundPage() {
	return (
		<AuthLayout
			title="Página não encontrada"
			description="O endereço acessado não existe ou foi removido."
		>
			<Card className="text-center">
				<CardHeader>
					<CardTitle className="text-5xl font-bold text-muted-foreground">
						404
					</CardTitle>
				</CardHeader>
				<CardContent>
					<Button asChild className="w-full">
						<Link to="/">Ir para o início</Link>
					</Button>
				</CardContent>
			</Card>
		</AuthLayout>
	);
}

export function UnauthorizedPage() {
	return (
		<AuthLayout
			title="Acesso negado"
			description="Você não tem permissão para acessar esta página."
		>
			<Card className="text-center">
				<CardContent className="pt-6">
					<Button asChild className="w-full">
						<Link to="/">Voltar ao início</Link>
					</Button>
				</CardContent>
			</Card>
		</AuthLayout>
	);
}

/** Erro de rota dentro do shell (padrão do router). */
export function RouteError(props: ErrorComponentProps) {
	return (
		<div className="py-10">
			<ErrorPanel {...props} />
		</div>
	);
}

/** 404 dentro do shell (padrão do router). */
export function RouteNotFound() {
	return (
		<div className="mx-auto max-w-lg space-y-4 py-16 text-center">
			<p className="text-5xl font-bold text-muted-foreground">404</p>
			<h1 className="text-xl font-semibold">Página não encontrada</h1>
			<Button asChild>
				<Link to="/">Ir para o início</Link>
			</Button>
		</div>
	);
}

export function PendingPage() {
	return <Spinner className="min-h-[40vh]" />;
}
