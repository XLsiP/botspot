import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the session cookie on every matched request and sends signed-out visitors of
// /dashboard and /w/* to /login. Return the response as-is so refreshed cookies reach the browser.
export async function updateSession(request: NextRequest) {
	let response = NextResponse.next({ request });
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
	if (!url || !key) return response;

	const supabase = createServerClient(url, key, {
		cookies: {
			getAll() {
				return request.cookies.getAll();
			},
			setAll(toSet, headers) {
				for (const { name, value } of toSet) request.cookies.set(name, value);
				response = NextResponse.next({ request });
				for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
				for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
			},
		},
	});

	const { data } = await supabase.auth.getClaims();
	const path = request.nextUrl.pathname;
	if (!data?.claims && (path.startsWith("/dashboard") || path.startsWith("/w/"))) {
		const login = request.nextUrl.clone();
		login.pathname = "/login";
		login.search = `?next=${encodeURIComponent(path)}`;
		return NextResponse.redirect(login);
	}
	return response;
}
