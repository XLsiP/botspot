// Only same-site paths, so a crafted link can't send someone to another site after sign-in.
export function safeNext(next: string | undefined | null): string {
	return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}
