import { useState } from 'react';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';

import { AuthLayout } from '@/widgets/auth-layout';
import { Button } from '@/shared/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/shared/ui/card';

interface LoginPageProps {
	redirect?: string;
	error?: string;
}

export function LoginPage({ redirect, error }: LoginPageProps) {
	const [navigating, setNavigating] = useState(false);
	const href = `/api/auth/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

	return (
		<AuthLayout
			title="Acesse o painel"
			description="Entre com seu usuário corporativo para continuar."
		>
			<Card>
				<CardHeader>
					<CardTitle>Login</CardTitle>
					<CardDescription>
						Use o provedor de identidade configurado para acessar a área
						administrativa.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{error && (
						<div
							role="alert"
							className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
						>
							<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
							<p>Não foi possível concluir o login. Tente novamente.</p>
						</div>
					)}
					<Button
						asChild
						className="w-full"
						aria-disabled={navigating || undefined}
					>
						{/* Navegação de documento: o fluxo OIDC é todo server-side. */}
						<a href={href} onClick={() => setNavigating(true)}>
							{navigating ? <Loader2 className="animate-spin" /> : <KeyRound />}
							Entrar
						</a>
					</Button>
				</CardContent>
			</Card>
		</AuthLayout>
	);
}
