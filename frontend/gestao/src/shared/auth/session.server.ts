import {deleteCookie, getCookie, getRequestHeader, getRequestIP, setCookie,} from '@tanstack/react-start/server';
import {LRUCache} from 'lru-cache';

import {backendFetch} from '@/shared/api/backend-client.server';
import {getPrisma} from '@/shared/db/prisma.server';
import {getServerEnv, getSessionCookieName, isProduction,} from '@/shared/config/env.server';
import {setLogUsuario} from '@/shared/lib/log-context.server';
import {maskIdentifier} from '@/shared/lib/log-mask.server';
import {getLogger, logStep} from '@/shared/lib/logger.server';

import {decodeJwtPayload, extractRoles, parseClaimPaths, resolveUsername,} from './claims';
import {decrypt, deriveKey, encrypt, hashSessionToken, randomToken,} from './crypto.server';
import {client, getOidcConfig} from './oidc.server';
import type {TipoAcesso} from './tipo-acesso';
import {parseTipoAcesso} from './tipo-acesso';
import type {Viewer} from './viewer';

const CACHE_TTL_MS = 5_000;
const CACHE_MAX_ENTRIES = 5_000;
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
}

const cache = new LRUCache<string, CacheEntry>({
	max: CACHE_MAX_ENTRIES,
	ttl: CACHE_TTL_MS,
	perf: { now: () => performance.now() },
});
const pendingLoads = new Map<string, Promise<ResolvedSession | null>>();
const refreshLocks = new Map<string, Promise<ResolvedSession | null>>();

/** A entrada nunca sobrevive além de `accessTokenExpiresAt - REFRESH_SKEW_MS`. */
function cacheSession(id: string, entry: CacheEntry) {
	const ttl = Math.min(
		CACHE_TTL_MS,
		entry.accessTokenExpiresAt - REFRESH_SKEW_MS - Date.now(),
	);
	if (ttl > 0) cache.set(id, entry, { ttl });
}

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

/**
 * Tipo de acesso decidido pelo backend (`GET /auth/me` → `tipo`); o token não carrega tipo/tenant.
 * Nunca lança: falha vira `null` (sem tipo, `hasRole` com `applicationTypes` nega).
 */
async function fetchApplicationType(
	accessToken: string,
): Promise<TipoAcesso | null> {
	try {
		const me = await backendFetch<{ tipo?: string | null } | undefined>(
			accessToken,
			'/auth/me',
		);
		return parseTipoAcesso(me?.tipo) ?? null;
	} catch (error) {
		getLogger().warn(
			{ err: error },
			'auth tipoAcesso.obter path=/auth/me resultado=falha tipo=null',
		);
		return null;
	}
}

/** `usuario` do log como no backend (`LoggingMdcFilter`): preferred_username → azp → sub. */
function bindLogUsuario(accessToken: string, subject: string) {
	setLogUsuario(resolveUsername(decodeJwtPayload(accessToken)) ?? subject);
}

function buildViewer(
	sessionId: string,
	tokens: { accessToken: string; idToken?: string | null },
	fallback: { subject: string; name: string; email: string | null },
	applicationType: string | null,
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
		applicationType: parseTipoAcesso(applicationType) ?? null,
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
	const keycloakSessionId =
		typeof idClaims.sid === 'string' && idClaims.sid ? idClaims.sid : null;
	const email = typeof idClaims.email === 'string' ? idClaims.email : null;
	const name =
		(typeof idClaims.name === 'string' && idClaims.name) ||
		(typeof idClaims.preferred_username === 'string' &&
			idClaims.preferred_username) ||
		email ||
		subject;
	const key = tokenKey();
	const applicationType = await fetchApplicationType(tokens.access_token);

	await getPrisma().authSession.create({
		data: {
			id,
			keycloakSessionId,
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
			applicationType,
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
	bindLogUsuario(tokens.access_token, subject);
	logStep(
		(show) =>
			`auth session.criar sessionId=${show(id)} subject=${show(subject)} tipo=${applicationType ?? '-'} maxAgeS=${maxAgeSeconds} resultado=ok`,
	);

	return buildViewer(
		id,
		{ accessToken: tokens.access_token, idToken: tokens.id_token },
		{ subject, name, email },
		applicationType,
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
	if (!refreshToken) {
		logStep(
			(show) =>
				`auth session.refresh sessionId=${show(id)} resultado=refresh-ilegivel`,
		);
		return null;
	}
	logStep((show) => `auth session.refresh sessionId=${show(id)} inicio`);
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
		const applicationType = await fetchApplicationType(tokens.access_token);
		await getPrisma().authSession.update({
			where: { id },
			data: {
				accessToken: encrypt(tokens.access_token, key),
				refreshToken: tokens.refresh_token
					? encrypt(tokens.refresh_token, key)
					: encryptedRefreshToken,
				idToken: tokens.id_token ? encrypt(tokens.id_token, key) : undefined,
				applicationType,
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
				applicationType,
			),
		};
		cacheSession(id, { session, accessTokenExpiresAt, lastSeenAt: now });
		logStep(
			(show) =>
				`auth session.refresh sessionId=${show(id)} tipo=${applicationType ?? '-'} resultado=ok`,
		);
		return session;
	} catch (error) {
		getLogger().warn(
			{ err: error },
			`auth session.refresh sessionId=${maskIdentifier(id)} resultado=falha`,
		);
		return null;
	}
}

async function loadSession(id: string): Promise<ResolvedSession | null> {
	const prisma = getPrisma();
	const row = await prisma.authSession.findUnique({ where: { id } });
	const now = Date.now();
	if (!row || row.expiresAt.getTime() <= now) {
		if (row) await prisma.authSession.deleteMany({ where: { id } });
		logStep(
			(show) =>
				`auth session.carregar sessionId=${show(id)} resultado=${row ? 'expirada' : 'inexistente'}`,
		);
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
		if (!row.refreshToken) {
			logStep(
				(show) =>
					`auth session.carregar sessionId=${show(id)} resultado=expirada-sem-refresh`,
			);
			return null;
		}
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
	if (!accessToken) {
		getLogger().warn(
			`auth session.carregar sessionId=${maskIdentifier(id)} resultado=token-ilegivel`,
		);
		return null;
	}

	const session: ResolvedSession = {
		accessToken,
		viewer: buildViewer(
			id,
			{ accessToken, idToken },
			base,
			row.applicationType ?? null,
		),
	};
	let lastSeenAt = row.lastSeenAt.getTime();
	if (now - lastSeenAt > LAST_SEEN_THROTTLE_MS) {
		lastSeenAt = now;
		void prisma.authSession
			.update({ where: { id }, data: { lastSeenAt: new Date(now) } })
			.catch(() => undefined);
	}
	cacheSession(id, {
		session,
		accessTokenExpiresAt: row.accessTokenExpiresAt.getTime(),
		lastSeenAt,
	});
	return session;
}

function loadSessionOnce(id: string): Promise<ResolvedSession | null> {
	let pending = pendingLoads.get(id);
	if (!pending) {
		pending = loadSession(id).finally(() => pendingLoads.delete(id));
		pendingLoads.set(id, pending);
	}
	return pending;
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
	if (hit && hit.accessTokenExpiresAt - now >= REFRESH_SKEW_MS) {
		bindLogUsuario(hit.session.accessToken, hit.session.viewer.subject);
		return hit.session;
	}
	cache.delete(id);

	const session = await loadSessionOnce(id);
	if (session) {
		bindLogUsuario(session.accessToken, session.viewer.subject);
	} else {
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
	logStep(
		(show) =>
			`auth session.encerrarPorSubject subject=${show(subject)} total=${rows.length}`,
	);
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
	logStep(
		(show) =>
			`auth session.encerrar sessionId=${show(id)} resultado=${row ? 'ok' : 'inexistente'}`,
	);
	const idToken = row?.idToken ? decrypt(row.idToken, tokenKey()) : undefined;
	return { idToken };
}

/** Limpeza oportunista de sessões expiradas. */
export async function purgeExpiredSessions() {
	const { count } = await getPrisma().authSession.deleteMany({
		where: { expiresAt: { lt: new Date() } },
	});
	getLogger().info(`auth session.purgar total=${count}`);
}
