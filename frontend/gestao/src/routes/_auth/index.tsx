import { createFileRoute } from '@tanstack/react-router';

import { HomePage } from '@/pages/home';
import { pageHead } from '@/shared/lib/head';

export const Route = createFileRoute('/_auth/')({
	head: pageHead('Início'),
	component: HomePage,
});
