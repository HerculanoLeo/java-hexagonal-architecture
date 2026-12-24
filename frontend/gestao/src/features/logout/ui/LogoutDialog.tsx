import { LOGOUT_ACTION } from '@/shared/auth';
import { Button } from '@/shared/ui/button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';

interface LogoutDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function LogoutDialog({ open, onOpenChange }: LogoutDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Deseja sair?</DialogTitle>
					<DialogDescription>
						Ao confirmar, seu usuário vai sair da área logada do sistema.
					</DialogDescription>
				</DialogHeader>
				<form method="POST" action={LOGOUT_ACTION}>
					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="secondary">
								Cancelar
							</Button>
						</DialogClose>
						<Button type="submit" variant="destructive">
							Sair
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
