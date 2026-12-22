import {
	deleteCookie,
	getCookie,
	getRequestHeader,
	getRequestIP,
	setCookie,
} from '@tanstack/react-start/server';

import { getPrisma } from '@/shared/db/prisma.server';
import {
	getServerEnv,
	getSessionCookieName,
	isProduction,
} from '@/shared/config/env.server';

import {
	APPLICATION_TYPE_CLAIM,
	decodeJwtPayload,
	extractRoles,
	extractString,
	parseClaimPaths,
} from './claims';
import {
	decrypt,
	deriveKey,
	encrypt,
	hashSessionToken,
	randomToken,
} from './crypto.server';
import { client, getOidcConfig } from './oidc.server';
import { parseTipoAcesso } from './tipo-acesso';
import type { Viewer } from './viewer';

const CACHE_TTL_MS = 5_000;
const REFRESH_SKEW_MS = 30_000;
const LAST_SEEN_THROTTLE_MS = 60_000;
const TOKEN_KEY_PURPOSE = 'gestao/session-tokens';

export interface ResolvedSession {
	viewer: Viewer;
	accessToken: string;
}

interface CacheEntry {
	session: ResolvedSession;
	accessTokenExpiresAt: number;
	lastSeenAt: number;
	cachedAt: number;
}

const cache = new Map<string, CacheEntry>();
const refreshLocks = new Map<string, Promise<ResolvedSession | null>>();

function tokenKey() {
	return deriveKey(getServerEnv().SESSION_SECRET, TOKEN_KEY_PURPOSE);
}

function sessionCookieOptions(maxAgeSeconds: number) {
	return {
		httpOnly: true,
		secure: isProduction(),
		sameSite: 'lax' as const,
		path: '/',
		maxAge: maxAgeSeconds,
	};
}

function clearSessionCookie() {
	deleteCookie(getSessionCookieName(), sessionCookieOptions(0));
}

export function invalidateSessionCache(sessionId?: string) {
	if (sessionId) cache.delete(sessionId);
	else cache.clear();
}

interface TokenSet {
	access_token: string;
	refresh_token?: string;
	id_token?: string;
	expires_in?: number;
	refresh_expires_in?: unknown;
}

function buildViewer(
	sessionId: string,
	tokens: { accessToken: string; idToken?: string | null },
	fallback: { subject: string; name: string; email: string | null },
): Viewer {
	const env = getServerEnv();
	const accessClaims = decodeJwtPayload(tokens.accessToken);
	const idClaims = decodeJwtPayload(tokens.idToken);
	const paths = parseClaimPaths(env.OIDC_ROLES_CLAIMS);
	const roles = extractRoles(accessClaims, paths);
	return {
		sessionId,
		subject: fallback.subject,
		name: fallback.name,
		email: fallback.email,
		roles: roles.length ? roles : extractRoles(idClaims, paths),
		applicationType:
			parseTipoAcesso(
				extractString(accessClaims, APPLICATION_TYPE_CLAIM) ??
					extractString(idClaims, APPLICATION_TYPE_CLAIM),
			) ?? null,
	};
}

/** Cria a sessão após o callback OIDC e grava o cookie. Retorna o viewer. */
export async function createSession(
	tokens: TokenSet,
	idClaims: client.IDToken,
) {
	const env = getServerEnv();
	const now = Date.now();
	const cookieValue = randomToken();
	const id = hashSessionToken(cookieValue);
	const refreshTtl =
		typeof tokens.refresh_expires_in === 'number' &&
		tokens.refresh_expires_in > 0
			? tokens.refresh_expires_in
			: undefined;
	const maxAgeSeconds = Math.min(
		env.SESSION_MAX_AGE_SECONDS,
		refreshTtl ?? env.SESSION_MAX_AGE_SECONDS,
	);
	const subject = idClaims.sub;
	const email = typeof idClaims.email === 'string' ? idClaims.email : null;
	const name =
		(typeof idClaims.name === 'string' && idClaims.name) ||
		(typeof idClaims.preferred_username === 'string' &&
			idClaims.preferred_username) ||
		email ||
		subject;
	const key = tokenKey();

	await getPrisma().authSession.create({
		data: {
			id,
			subject,
			name,
			email,
			ipAddress: getRequestIP({ xForwardedFor: true }) ?? null,
			userAgent: getRequestHeader('user-agent') ?? null,
			accessToken: encrypt(tokens.access_token, key),
			refreshToken: tokens.refresh_token
				? encrypt(tokens.refresh_token, key)
				: null,
			idToken: tokens.id_token ? encrypt(tokens.id_token, key) : null,
			accessTokenExpiresAt: new Date(now + (tokens.expires_in ?? 300) * 1000),
			refreshTokenExpiresAt: refreshTtl
				? new Date(now + refreshTtl * 1000)
				: null,
			expiresAt: new Date(now + maxAgeSeconds * 1000),
		},
	});

	setCookie(
		getSessionCookieName(),
		cookieValue,
		sessionCookieOptions(maxAgeSeconds),
	);

	return buildViewer(
		id,
		{ accessToken: tokens.access_token, idToken: tokens.id_token },
		{ subject, name, email },
	);
}

async function refreshSession(
	id: string,
	encryptedRefreshToken: string,
	base: {
		subject: string;
		name: string;
		email: string | null;
		idToken: string | null;
	},
): Promise<ResolvedSession | null> {
	const key = tokenKey();
	const refreshToken = decrypt(encryptedRefreshToken, key);
	if (!refreshToken) return null;
	try {
		const config = await getOidcConfig();
		const tokens = await client.refreshTokenGrant(config, refreshToken);
		const now = Date.now();
		const refreshTtl =
			typeof tokens.refresh_expires_in === 'number' &&
			tokens.refresh_expires_in > 0
				? tokens.refresh_expires_in
				: undefined;
		const accessTokenExpiresAt = now + (tokens.expires_in ?? 300) * 1000;
		await getPrisma().authSession.update({
			where: { id },
			data: {
				accessToken: encrypt(tokens.access_token, key),
				refreshToken: tokens.refresh_token
					? encrypt(tokens.refresh_token, key)
					: encryptedRefreshToken,
				idToken: tokens.id_token ? encrypt(tokens.id_token, key) : undefined,
				accessTokenExpiresAt: new Date(accessTokenExpiresAt),
				...(refreshTtl
					? { refreshTokenExpiresAt: new Date(now + refreshTtl * 1000) }
					: {}),
				lastSeenAt: new Date(now),
			},
		});
		const session: ResolvedSession = {
			accessToken: tokens.access_token,
			viewer: buildViewer(
				id,
				{
					accessToken: tokens.access_token,
					idToken: tokens.id_token ?? base.idToken,
				},
				base,
			),
		};
		cache.set(id, {
			session,
			accessTokenExpiresAt,
			lastSeenAt: now,
			cachedAt: now,
		});
		return session;
	} catch {
		return null;
	}
}

async function loadSession(id: string): Promise<ResolvedSession | null> {
	const prisma = getPrisma();
	const row = await prisma.authSession.findUnique({ where: { id } });
	const now = Date.now();
	if (!row || row.expiresAt.getTime() <= now) {
		if (row) await prisma.authSession.deleteMany({ where: { id } });
		return null;
	}

	const key = tokenKey();
	const idToken = row.idToken ? (decrypt(row.idToken, key) ?? null) : null;
	const base = {
		subject: row.subject,
		name: row.name,
		email: row.email,
		idToken,
	};

	if (row.accessTokenExpiresAt.getTime() - now < REFRESH_SKEW_MS) {
		if (!row.refreshToken) return null;
		let pending = refreshLocks.get(id);
		if (!pending) {
			pending = refreshSession(id, row.refreshToken, base).finally(() =>
				refreshLocks.delete(id),
			);
			refreshLocks.set(id, pending);
		}
		return pending;
	}

	const accessToken = decrypt(row.accessToken, key);
	if (!accessToken) return null;

	const session: ResolvedSession = {
		accessToken,
		viewer: buildViewer(id, { accessToken, idToken }, base),
	};
	let lastSeenAt = row.lastSeenAt.getTime();
	if (now - lastSeenAt > LAST_SEEN_THROTTLE_MS) {
		lastSeenAt = now;
		void prisma.authSession
			.update({ where: { id }, data: { lastSeenAt: new Date(now) } })
			.catch(() => undefined);
	}
	cache.set(id, {
		session,
		accessTokenExpiresAt: row.accessTokenExpiresAt.getTime(),
		lastSeenAt,
		cachedAt: now,
	});
	return session;
}

/**
 * Sessão do request atual (cookie → banco, cache de 5 s por processo, refresh automático).
 * Sessão inválida apaga a linha e o cookie.
 */
export async function getCurrentSession(): Promise<ResolvedSession | null> {
	const cookieValue = getCookie(getSessionCookieName());
	if (!cookieValue) return null;
	const id = hashSessionToken(cookieValue);
	const now = Date.now();

	const hit = cache.get(id);
	if (
		hit &&
		now - hit.cachedAt < CACHE_TTL_MS &&
		hit.accessTokenExpiresAt - now >= REFRESH_SKEW_MS
	) {
		return hit.session;
	}
	cache.delete(id);

	const session = await loadSession(id);
	if (!session) {
		await destroySessionById(id);
		clearSessionCookie();
	}
	return session;
}

export async function destroySessionById(id: string) {
	cache.delete(id);
	await getPrisma().authSession.deleteMany({ where: { id } });
}

export async function destroySessionsBySubject(subject: string) {
	const prisma = getPrisma();
	const rows = await prisma.authSession.findMany({
		where: { subject },
		select: { id: true },
	});
	for (const { id } of rows) cache.delete(id);
	await prisma.authSession.deleteMany({ where: { subject } });
}

/** Encerra a sessão do request (logout/401). Retorna o id_token para o logout RP-initiated. */
export async function destroyCurrentSession(): Promise<{ idToken?: string }> {
	const cookieValue = getCookie(getSessionCookieName());
	clearSessionCookie();
	if (!cookieValue) return {};
	const id = hashSessionToken(cookieValue);
	cache.delete(id);
	const prisma = getPrisma();
	const row = await prisma.authSession.findUnique({
		where: { id },
		select: { idToken: true },
	});
	await prisma.authSession.deleteMany({ where: { id } });
	const idToken = row?.idToken ? decrypt(row.idToken, tokenKey()) : undefined;
	return { idToken };
}

/** Limpeza oportunista de sessões expiradas. */
export async function purgeExpiredSessions() {
	await getPrisma().authSession.deleteMany({
		where: { expiresAt: { lt: new Date() } },
	});
}
