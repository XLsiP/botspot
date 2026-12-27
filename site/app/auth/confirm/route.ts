import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server.ts";
import { safeNext } from "@/lib/safeNext.ts";

// Discord sign-in comes back here with ?code= (or ?error=). The sign-in email links here too. Supports the token_hash link (recommended template in
// docs/cloud-setup.md) and the default ?code= link.
export async function GET(request: NextRequest) {
	const params = request.nextUrl.searchParams;
	const next = safeNext(params.get("next"));
	const supabase = await createClient();

	const tokenHash = params.get("token_hash");
	const type = params.get("type") as EmailOtpType | null;
	const code = params.get("code");
	let ok = false;
	if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
	else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;

	if (!ok) {
		const msg = tokenHash
			? "That sign-in link has expired or was already used. Send a new one."
			: params.get("error") === "access_denied"
				? "Sign-in was cancelled. Try again when you're ready."
				: "Sign-in didn't finish. Try again, and check that your Discord account has a verified email.";
		return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, request.url));
	}
	// Join any team that invited this email since the account was created.
	await supabase.rpc("accept_my_invites");
	return NextResponse.redirect(new URL(next, request.url));
}
