import { Link } from '@tanstack/react-router';

import { AuthLayout } from '@/widgets/auth-layout';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';

export function RegisterPage() {
	return (
		<AuthLayout
			title="Cadastro"
			description="O cadastro de novos usuários será disponibilizado em breve."
		>
			<Card>
				<CardContent className="pt-6">
					<Button asChild variant="outline" className="w-full">
						<Link to="/login">Voltar ao login</Link>
					</Button>
				</CardContent>
			</Card>
		</AuthLayout>
	);
}
