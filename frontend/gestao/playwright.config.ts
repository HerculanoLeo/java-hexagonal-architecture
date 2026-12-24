import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

/**
 * Smoke E2E: sobe o build (`.output`) com env mínima. Fluxos autenticados exigem
 * Keycloak + backend reais e ficam atrás de E2E_BASE_URL (ambiente já de pé).
 */
export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	retries: process.env.CI ? 2 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: { baseURL, trace: 'on-first-retry' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: process.env.E2E_BASE_URL
		? undefined
		: {
				command: 'node .output/server/index.mjs',
				url: `${baseURL}/health`,
				reuseExistingServer: !process.env.CI,
				env: {
					PORT: String(port),
					NODE_ENV: 'production',
					APP_URL: baseURL,
					BACKEND_URL: 'http://localhost:9/api/v1',
					DATABASE_URL:
						process.env.DATABASE_URL ??
						'postgresql://null:null@localhost:5432/null?schema=gestao',
					OIDC_ISSUER: 'http://localhost:9/realms/e2e',
					OIDC_CLIENT_ID: 'e2e',
					SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e',
				},
			},
});
