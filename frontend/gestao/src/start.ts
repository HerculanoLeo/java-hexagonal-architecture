import { createCsrfMiddleware, createStart } from '@tanstack/react-start';

import { apiHttpErrorAdapter } from '@/shared/api/api-error';

/** Bloqueia requisições cross-site que alteram estado (server fns POST, logout). */
const csrfMiddleware = createCsrfMiddleware({
	filter: ({ request }) =>
		request.method !== 'GET' && request.method !== 'HEAD',
});

export const startInstance = createStart(() => ({
	requestMiddleware: [csrfMiddleware],
	serializationAdapters: [apiHttpErrorAdapter],
}));
