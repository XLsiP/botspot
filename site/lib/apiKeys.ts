import { createHash, randomBytes } from "node:crypto";

// Upload keys look like apt_<43 base64url chars>. Only the SHA-256 is stored; the key is shown once.
export const KEY_PREFIX = "apt_";

export function newApiKey(): { key: string; prefix: string; hash: string } {
	const key = KEY_PREFIX + randomBytes(32).toString("base64url");
	return { key, prefix: key.slice(0, 10), hash: hashApiKey(key) };
}

export function hashApiKey(key: string): string {
	return createHash("sha256").update(key).digest("hex");
}

// Reads "Authorization: Bearer apt_..." and returns the key, or null when it's missing or malformed.
export function keyFromAuthHeader(header: string | null): string | null {
	if (!header) return null;
	const m = /^Bearer\s+(apt_[A-Za-z0-9_-]{43})$/.exec(header.trim());
	return m ? m[1] : null;
}
