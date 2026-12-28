import type { NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/proxy.ts";

export async function proxy(request: NextRequest) {
	return updateSession(request);
}

export const config = {
	// Only pages that use the session. The landing page and the upload API skip it.
	matcher: ["/dashboard/:path*", "/w/:path*", "/download", "/login", "/signup", "/password", "/auth/:path*"],
};
