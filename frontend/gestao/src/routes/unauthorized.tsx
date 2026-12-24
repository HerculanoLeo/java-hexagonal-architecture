import { createFileRoute } from '@tanstack/react-router';

import { UnauthorizedPage } from '@/pages/common';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/unauthorized')({
	head: pageHead('Acesso negado'),
	component: UnauthorizedPage,
});
