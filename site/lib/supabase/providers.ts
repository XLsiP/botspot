import "server-only";
import { env } from "../env.ts";
import { ALL_PROVIDERS, enabledProviders, type Provider } from "../signIn.ts";

// The sign-in buttons to show. Turning a provider on in Supabase makes its button appear within a minute.
// If Supabase doesn't answer, show them all: one that isn't on fails later, but nobody is locked out.
export async function signInProviders(): Promise<Provider[]> {
	try {
		const res = await fetch(`${env.supabaseUrl()}/auth/v1/settings`, {
			headers: { apikey: env.supabaseKey() },
			next: { revalidate: 60 },
			signal: AbortSignal.timeout(3000),
		});
		if (res.ok) return enabledProviders(await res.json());
		console.error(`Reading sign-in settings failed: ${res.status}`);
	} catch (error) {
		console.error("Reading sign-in settings failed", error);
	}
	return ALL_PROVIDERS;
}
