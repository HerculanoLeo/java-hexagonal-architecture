import {
	deleteCookie,
	getCookie,
	setCookie,
} from '@tanstack/react-start/server';

import { getServerEnv, isProduction } from '@/shared/config/env.server';
import { maskPath } from '@/shared/lib/log-mask.server';
import { getLogger, logStep } from '@/shared/lib/logger.server';

import { decrypt, deriveKey, encrypt } from './crypto.server';
import {
	client,
	getOidcConfig,
	getPostLogoutRedirectUri,
	getRedirectUri,
} from './oidc.server';
import { sanitizeRedirect } from './redirect';
import { createSession, destroyCurrentSession } from './session.server';
import type { Viewer } from './viewer';

const TX_MAX_AGE_SECONDS = 600;
const TX_KEY_PURPOSE = 'gestao/oidc-transaction';

interface OidcTransaction {
	state: string;
	nonce: string;
	verifier: string;
	redirect: string;
}

function txCookieName() {
	return isProduction() ? '__Host-gestao.oidc' : 'gestao.oidc';
}

function txCookieOptions(maxAge: number) {
	return {
		httpOnly: true,
		secure: isProduction(),
		sameSite: 'lax' as const,
		path: '/',
		maxAge,
	};
}

function txKey() {
	return deriveKey(getServerEnv().SESSION_SECRET, TX_KEY_PURPOSE);
}

/** Inicia o Authorization Code + PKCE. Retorna a URL do IdP. */
export async function beginLogin(redirectParam: unknown): Promise<string> {
	const env = getServerEnv();
	const config = await getOidcConfig();
	const tx: OidcTransaction = {
		state: client.randomState(),
		nonce: client.randomNonce(),
		verifier: client.randomPKCECodeVerifier(),
		redirect: sanitizeRedirect(redirectParam),
	};
	setCookie(
		txCookieName(),
		encrypt(JSON.stringify(tx), txKey()),
		txCookieOptions(TX_MAX_AGE_SECONDS),
	);
	const url = client.buildAuthorizationUrl(config, {
		redirect_uri: getRedirectUri(),
		scope: env.OIDC_SCOPES,
		code_challenge: await client.calculatePKCECodeChallenge(tx.verifier),
		code_challenge_method: 'S256',
		state: tx.state,
		nonce: tx.nonce,
	});
	logStep(
		(show) => `auth login.inicio redirect=${maskPath(tx.redirect, show)}`,
	);
	return url.toString();
}

function readTransaction(): OidcTransaction | undefined {
	const raw = getCookie(txCookieName());
	deleteCookie(txCookieName(), txCookieOptions(0));
	if (!raw) return undefined;
	const json = decrypt(raw, txKey());
	if (!json) return undefined;
	try {
		const tx = JSON.parse(json) as Partial<OidcTransaction>;
		if (!tx.state || !tx.nonce || !tx.verifier) return undefined;
		return {
			...tx,
			redirect: sanitizeRedirect(tx.redirect),
		} as OidcTransaction;
	} catch {
		return undefined;
	}
}

export class LoginError extends Error {
	constructor(readonly code: 'transaction' | 'provider' | 'exchange') {
		super(`OIDC login failed: ${code}`);
	}
}

export interface CompletedLogin {
	viewer: Viewer;
	accessToken: string;
	redirectTo: string;
}

/** Valida o callback (state, PKCE, id_token) e cria a sessão. */
export async function completeLogin(requestUrl: URL): Promise<CompletedLogin> {
	const tx = readTransaction();
	if (!tx) throw new LoginError('transaction');
	if (requestUrl.searchParams.has('error')) throw new LoginError('provider');

	// O redirect_uri enviado ao token endpoint precisa ser o público (APP_URL), não o interno.
	const callbackUrl = new URL(getRedirectUri());
	callbackUrl.search = requestUrl.search;

	const config = await getOidcConfig();
	let tokens: Awaited<ReturnType<typeof client.authorizationCodeGrant>>;
	try {
		tokens = await client.authorizationCodeGrant(config, callbackUrl, {
			pkceCodeVerifier: tx.verifier,
			expectedState: tx.state,
			expectedNonce: tx.nonce,
			idTokenExpected: true,
		});
	} catch (error) {
		getLogger().warn(
			{ err: error },
			'auth login.callback etapa=token-exchange resultado=falha',
		);
		throw new LoginError('exchange');
	}
	const claims = tokens.claims();
	if (!claims) throw new LoginError('exchange');

	const viewer = await createSession(
		{
			access_token: tokens.access_token,
			refresh_token: tokens.refresh_token,
			id_token: tokens.id_token,
			expires_in: tokens.expiresIn(),
			refresh_expires_in: tokens.refresh_expires_in,
		},
		claims,
	);
	logStep(
		(show) =>
			`auth login.fim sessionId=${show(viewer.sessionId)} subject=${show(viewer.subject)} roles=${viewer.roles.length} redirect=${maskPath(tx.redirect, show)} resultado=ok`,
	);
	return { viewer, accessToken: tokens.access_token, redirectTo: tx.redirect };
}

/** Encerra a sessão local e retorna a URL de logout do IdP (ou `/login`). */
export async function logout(): Promise<string> {
	const { idToken } = await destroyCurrentSession();
	try {
		const config = await getOidcConfig();
		if (!config.serverMetadata().end_session_endpoint) {
			getLogger().info('auth logout resultado=local endSession=ausente');
			return '/login';
		}
		const url = client
			.buildEndSessionUrl(config, {
				post_logout_redirect_uri: getPostLogoutRedirectUri(),
				client_id: getServerEnv().OIDC_CLIENT_ID,
				...(idToken ? { id_token_hint: idToken } : {}),
			})
			.toString();
		getLogger().info(
			`auth logout resultado=idp idTokenHint=${Boolean(idToken)}`,
		);
		return url;
	} catch (error) {
		getLogger().warn({ err: error }, 'auth logout resultado=fallback-local');
		return '/login';
	}
}
