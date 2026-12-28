import { cloudConfigured, emailSignInOn } from "@/lib/env.ts";
import type { SignInOptions } from "@/lib/signIn.ts";
import { signInProviders } from "@/lib/supabase/providers.ts";

// Which ways to sign in are switched on, for the popup on the static homepage. Same answer for everyone.
export async function GET() {
	if (!cloudConfigured()) return Response.json({ error: "Accounts aren't set up." }, { status: 503 });
	const options: SignInOptions = { providers: await signInProviders(), byEmail: emailSignInOn() };
	return Response.json(options, { headers: { "cache-control": "public, max-age=60" } });
}
