import { NextResponse, type NextRequest } from "next/server";
import { hashApiKey, keyFromAuthHeader } from "@/lib/apiKeys.ts";
import plugin from "@/lib/setupPlugin.json";
import { pluginWithKey } from "@/lib/setupPrompt.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";

// The plugin with the caller's own upload key inside, for an AI that sets BotSpot up on someone's computer
// (lib/setupPrompt.ts). Contract: docs/upload-api.md.
export async function GET(request: NextRequest) {
	const fail = (status: number, error: string) =>
		NextResponse.json({ error }, { status, headers: { "cache-control": "no-store" } });

	const key = keyFromAuthHeader(request.headers.get("authorization"));
	if (!key) return fail(401, "Missing or malformed upload key. Send Authorization: Bearer apt_...");
	const { data, error } = await createAdminClient()
		.from("api_keys")
		.select("revoked_at")
		.eq("key_hash", hashApiKey(key))
		.maybeSingle();
	if (error) return fail(500, "Could not check the key. Try again.");
	if (!data || data.revoked_at) return fail(401, "This upload key is not valid. Copy a new prompt on the Download page.");

	return new NextResponse(pluginWithKey(plugin.rbxmx, key), {
		headers: {
			"content-type": "application/octet-stream",
			"content-disposition": 'attachment; filename="BotSpot.rbxmx"',
			"cache-control": "no-store",
		},
	});
}
