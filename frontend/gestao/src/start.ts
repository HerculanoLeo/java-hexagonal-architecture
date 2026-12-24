import { createCsrfMiddleware, createStart } from '@tanstack/react-start';

import { apiHttpErrorAdapter } from '@/shared/api/api-error';
import {
	requestLogMiddleware,
	serverFnLogMiddleware,
} from '@/shared/lib/log-middleware';

/** Bloqueia requisições cross-site que alteram estado (server fns POST, logout). */
const csrfMiddleware = createCsrfMiddleware({
	filter: ({ request }) =>
		request.method !== 'GET' && request.method !== 'HEAD',
});

export const startInstance = createStart(() => ({
	// Log primeiro: o uid/X-Request-Id também cobre requisições barradas pelo CSRF.
	requestMiddleware: [requestLogMiddleware, csrfMiddleware],
	functionMiddleware: [serverFnLogMiddleware],
	serializationAdapters: [apiHttpErrorAdapter],
}));
