// Share links look like /r/<32 hex characters>. The database makes the code (report_shares.token).
export function isShareToken(token: string): boolean {
	return /^[0-9a-f]{32}$/.test(token);
}

export function shareUrl(site: string, token: string): string {
	return `${site}/r/${token}`;
}
