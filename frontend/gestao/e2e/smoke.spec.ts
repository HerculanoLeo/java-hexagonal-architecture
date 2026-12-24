import { expect, test } from '@playwright/test';

test('health responde UP', async ({ request }) => {
	const response = await request.get('/health');
	expect(response.ok()).toBe(true);
	expect(await response.json()).toEqual({ status: 'UP' });
});

test('rota protegida sem sessão redireciona para o login preservando o destino', async ({
	page,
}) => {
	await page.goto('/administracao/acesso/usuarios?page=2');
	await expect(page).toHaveURL(/\/login\?redirect=/);
	expect(new URL(page.url()).searchParams.get('redirect')).toContain(
		'/administracao/acesso/usuarios',
	);
	await expect(
		page.getByRole('heading', { name: 'Acesse o painel' }),
	).toBeVisible();
});

test('login renderiza com link para o fluxo OIDC server-side', async ({
	page,
}) => {
	await page.goto('/login?redirect=/me');
	const entrar = page.getByRole('link', { name: 'Entrar' });
	await expect(entrar).toHaveAttribute(
		'href',
		'/api/auth/login?redirect=%2Fme',
	);
});

test('login com erro exibe alerta', async ({ page }) => {
	await page.goto('/login?error=code');
	await expect(page.getByRole('alert')).toContainText(
		'Não foi possível concluir o login',
	);
});

test('redirect externo é descartado', async ({ page }) => {
	await page.goto('/login?redirect=//evil.com');
	await expect(page.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
		'href',
		'/api/auth/login',
	);
});

test('logout exige POST', async ({ request }) => {
	const response = await request.get('/api/auth/logout', { maxRedirects: 0 });
	expect(response.status()).toBeGreaterThanOrEqual(400);
});
