import {
	createCipheriv,
	createDecipheriv,
	createHash,
	hkdfSync,
	randomBytes,
} from 'node:crypto';

const VERSION = 'v1';
const keyCache = new Map<string, Buffer>();

/** Chave AES-256 derivada de `SESSION_SECRET` por propósito (HKDF-SHA256). */
export function deriveKey(secret: string, purpose: string) {
	const cacheKey = `${purpose}:${secret}`;
	let key = keyCache.get(cacheKey);
	if (!key) {
		key = Buffer.from(hkdfSync('sha256', secret, 'gestao-bff', purpose, 32));
		keyCache.set(cacheKey, key);
	}
	return key;
}

/** AES-256-GCM → `v1.<iv>.<tag>.<ciphertext>` (base64url). */
export function encrypt(plaintext: string, key: Buffer) {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key, iv);
	const ciphertext = Buffer.concat([
		cipher.update(plaintext, 'utf8'),
		cipher.final(),
	]);
	return [
		VERSION,
		iv.toString('base64url'),
		cipher.getAuthTag().toString('base64url'),
		ciphertext.toString('base64url'),
	].join('.');
}

/** Retorna `undefined` para valor adulterado, de outra chave ou malformado. */
export function decrypt(payload: string, key: Buffer) {
	const [version, iv, tag, ciphertext] = payload.split('.');
	if (version !== VERSION || !iv || !tag || !ciphertext) return undefined;
	try {
		const decipher = createDecipheriv(
			'aes-256-gcm',
			key,
			Buffer.from(iv, 'base64url'),
		);
		decipher.setAuthTag(Buffer.from(tag, 'base64url'));
		return Buffer.concat([
			decipher.update(Buffer.from(ciphertext, 'base64url')),
			decipher.final(),
		]).toString('utf8');
	} catch {
		return undefined;
	}
}

export function randomToken(bytes = 32) {
	return randomBytes(bytes).toString('base64url');
}

/** Id persistido da sessão: hash do valor do cookie (vazamento do banco não permite sequestro). */
export function hashSessionToken(token: string) {
	return createHash('sha256').update(token).digest('base64url');
}
