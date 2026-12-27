import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { returnProblem } from "@/lib/signIn.ts";

// Google, GitHub and Discord come back here with ?code= (or ?error=). Links in our emails land here too, as a
// token_hash (the templates in docs/launch-steps.md, which work in any browser) or Supabase's default ?code=.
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
		const login = new URL("/login", request.url);
		login.search = String(new URLSearchParams({ error: returnProblem(params), next }));
		return NextResponse.redirect(login);
	}
	// Join any team that invited this email since the account was created.
	await supabase.rpc("accept_my_invites");
	return NextResponse.redirect(new URL(next, request.url));
}
