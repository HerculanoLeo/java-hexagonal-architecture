import { z } from 'zod';

import type { ValueOf } from '@/shared/lib/types';
import { StatusVariant, defineStatusMap } from '@/shared/ui/status-badge';

export const Status = {
	ATIVO: 'A',
	INATIVO: 'I',
} as const;
export type Status = ValueOf<typeof Status>;

export const statusSchema = z.enum(Status);

export const STATUS_LABEL: Record<Status, string> = {
	[Status.ATIVO]: 'Ativo',
	[Status.INATIVO]: 'Inativo',
};

export const ativoInativoStatus = defineStatusMap<Status>({
	[Status.ATIVO]: {
		label: STATUS_LABEL[Status.ATIVO],
		variant: StatusVariant.SUCCESS,
	},
	[Status.INATIVO]: {
		label: STATUS_LABEL[Status.INATIVO],
		variant: StatusVariant.MUTED,
	},
});

export const statusOptions = Object.values(Status).map((value) => ({
	value,
	label: STATUS_LABEL[value],
}));
