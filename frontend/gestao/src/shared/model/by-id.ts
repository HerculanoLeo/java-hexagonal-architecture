import { z } from 'zod';

export const byIdSchema = z.object({ id: z.string().trim().min(1) });

export type ById = z.infer<typeof byIdSchema>;
