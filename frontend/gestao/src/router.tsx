import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { createRouter, isRedirect } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';

import { PendingPage, RouteError, RouteNotFound } from '@/pages/common';
import { isApiStatus } from '@/shared/api/api-error';
import { routeTree } from './routeTree.gen';

export function getRouter() {
	// Server fns chamadas por queries/mutations podem lançar redirect (sessão encerrada)
	// ou 401; ambos levam ao login sem depender de cada tela.
	const handleAuthError = (error: unknown) => {
		if (typeof window === 'undefined') return;
		if (isRedirect(error)) {
			void router.navigate({ ...error.options, replace: true });
		} else if (isApiStatus(error, 401)) {
			void router.navigate({
				to: '/login',
				search: { redirect: router.state.location.href },
				replace: true,
			});
		}
	};

	const queryClient = new QueryClient({
		queryCache: new QueryCache({ onError: handleAuthError }),
		mutationCache: new MutationCache({ onError: handleAuthError }),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				retry: (failureCount, error) =>
					failureCount < 1 &&
					!isRedirect(error) &&
					!isApiStatus(error, 400, 401, 403, 404),
			},
			mutations: { retry: 0 },
		},
	});

	const router = createRouter({
		routeTree,
		context: { queryClient },
		defaultPreload: 'intent',
		defaultPreloadStaleTime: 0,
		scrollRestoration: true,
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: RouteNotFound,
		defaultPendingComponent: PendingPage,
	});

	setupRouterSsrQueryIntegration({ router, queryClient });

	return router;
}
