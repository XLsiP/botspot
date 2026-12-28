// The rules behind sign-in that need no server: which buttons show, what counts as a valid entry, and what
// each problem says. Problems travel in the address as a code, so a crafted link can't put words on the page.

export const PROVIDERS = { google: "Google", discord: "Discord", github: "GitHub" } as const;
export type Provider = keyof typeof PROVIDERS;
export const ALL_PROVIDERS = Object.keys(PROVIDERS) as Provider[];

// What /api/sign-in-options answers.
export type SignInOptions = { providers: Provider[]; byEmail: boolean };

export function isProvider(value: unknown): value is Provider {
	return typeof value === "string" && Object.hasOwn(PROVIDERS, value);
}

// Supabase's public settings say which providers are switched on. A button for any other one leads to an error page.
export function enabledProviders(settings: unknown): Provider[] {
	const external = (settings as { external?: Record<string, unknown> } | null)?.external;
	if (!external || typeof external !== "object") return ALL_PROVIDERS;
	return ALL_PROVIDERS.filter((p) => external[p] === true);
}

// Whether a browser's cookies include Supabase's session (split into .0, .1 when it's long). Only good for choosing
// which buttons to show: the cookie may be expired or made up, and the server checks it properly.
export function looksSignedIn(cookies: string): boolean {
	return /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.0)?=[^;\s]/.test(cookies);
}

export const MIN_PASSWORD = 8;
const MAX_PASSWORD_BYTES = 72; // the longest Supabase accepts

export function passwordProblem(password: string): Problem | null {
	if (password.length < MIN_PASSWORD) return "short_password";
	if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return "long_password";
	return null;
}

export function cleanEmail(value: unknown): string | null {
	const email = String(value ?? "")
		.trim()
		.toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

const PROBLEMS = {
	email: "Enter a valid email address.",
	wrong: "That email and password don't match. If you joined with a button below, use that button.",
	too_many: "Too many tries. Wait a few minutes, then try again.",
	send: "Couldn't send the email. Try again in a few minutes.",
	down: "Sign-in isn't answering right now. Try again in a minute.",
	cancelled: "Sign-in was cancelled. Try again when you're ready.",
	unfinished: "Sign-in didn't finish. Try again, and check that the account you picked has a verified email.",
	link: "That link has expired or was already used. Ask for a new one.",
	link_browser: "Open the link in the same browser you asked for it from, or ask for a new one.",
	short_password: `Use at least ${MIN_PASSWORD} characters.`,
	long_password: "That password is too long. Use 72 characters or fewer.",
	weak_password: "That password is too easy to guess. Try a longer one.",
	same_password: "That's already your password. Pick a new one, or go to your reports.",
	stale: "For safety, ask for a new link before changing your password.",
	save: "Couldn't save your password. Try again in a minute.",
} as const;
export type Problem = keyof typeof PROBLEMS;

export function problemText(code: string | undefined): string | undefined {
	return code && Object.hasOwn(PROBLEMS, code) ? PROBLEMS[code as Problem] : undefined;
}

type AuthError = { code?: string; status?: number };

export function signInProblem(error: AuthError): Problem {
	if (error.status === 429) return "too_many";
	if (error.code === "invalid_credentials" || error.code === "email_not_confirmed") return "wrong";
	return "down";
}

export function savePasswordProblem(error: AuthError): Problem {
	if (error.status === 429) return "too_many";
	if (error.code === "weak_password") return "weak_password";
	if (error.code === "same_password") return "same_password";
	if (error.code === "reauthentication_needed" || error.code === "session_not_found") return "stale";
	return "save";
}

// Why someone came back to /auth/confirm without being signed in.
export function returnProblem(params: URLSearchParams): Problem {
	if (params.get("token_hash") || params.get("error_code") === "otp_expired") return "link";
	if (params.get("error") === "access_denied") return "cancelled";
	return params.get("code") && params.get("from") === "email" ? "link_browser" : "unfinished";
}
