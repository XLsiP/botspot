import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "../env.ts";

// Full-access client (skips RLS). Only for the upload API, the Stripe webhook and server actions
// that have already checked who is asking. Never import this from a client component.
export function createAdminClient() {
	return createClient(env.supabaseUrl(), env.supabaseSecret(), {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}
