// Only same-site paths, so a crafted link can't send someone to another site after sign-in.
// Backslashes and control characters are refused because URL parsers read "/\t/x" and "/\x" as "//x".
export function safeNext(next: string | undefined | null): string {
	return next && /^\/(?!\/)[^\\\u0000-\u001f\u007f]*$/.test(next) ? next : "/dashboard";
}
