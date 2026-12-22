import type { ComponentProps, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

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

interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: ReactNode;
	confirmLabel: string;
	confirmVariant?: ComponentProps<typeof Button>['variant'];
	pending?: boolean;
	onConfirm: () => void;
}

/** Confirmação de ação destrutiva/sensível. Mantém aberto enquanto `pending`. */
export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	confirmVariant = 'default',
	pending = false,
	onConfirm,
}: ConfirmDialogProps) {
	return (
		<Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button type="button" variant="secondary" disabled={pending}>
							Cancelar
						</Button>
					</DialogClose>
					<Button
						type="button"
						variant={confirmVariant}
						disabled={pending}
						aria-busy={pending || undefined}
						onClick={onConfirm}
					>
						{pending && <Loader2 className="animate-spin" />}
						{confirmLabel}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
