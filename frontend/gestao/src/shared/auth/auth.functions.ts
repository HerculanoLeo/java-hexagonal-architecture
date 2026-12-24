import { createServerFn } from '@tanstack/react-start';

import { getCurrentSession } from './session.server';
import type { Viewer } from './viewer';

/** Viewer da sessão atual ou `null` (usado no `beforeLoad` — só UX; a autorização real é o middleware). */
export const getViewer = createServerFn({ method: 'GET' }).handler(
	async (): Promise<Viewer | null> => {
		const session = await getCurrentSession();
		return session?.viewer ?? null;
	},
);
