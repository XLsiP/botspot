import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "../env.ts";

// A Supabase client acting as the signed-in user (RLS applies). Use in server components,
// server actions and route handlers.
export async function createClient() {
	const cookieStore = await cookies();
	return createServerClient(env.supabaseUrl(), env.supabaseKey(), {
		cookies: {
			getAll() {
				return cookieStore.getAll();
			},
			setAll(toSet) {
				try {
					for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
				} catch {
					// Server components can't set cookies; proxy.ts refreshes the session instead.
				}
			},
		},
	});
}

// The signed-in user's id and email from a verified token, or null.
export async function currentUser(): Promise<{ id: string; email: string } | null> {
	const supabase = await createClient();
	const { data, error } = await supabase.auth.getClaims();
	if (error || !data?.claims?.sub) return null;
	return { id: data.claims.sub, email: String(data.claims.email ?? "") };
}
