import { NextResponse, type NextRequest } from "next/server";
import { hashApiKey, keyFromAuthHeader } from "@/lib/apiKeys.ts";
import { billingOn } from "@/lib/env.ts";
import { effectivePlan } from "@/lib/plans.ts";
import { siteUrl } from "@/lib/siteUrl.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";
import { MAX_BODY_BYTES, MAX_UPLOADS_PER_HOUR, parseUpload } from "@/lib/upload.ts";

// Upload one report. Called by the Studio plugin and the web runner, only when the developer
// chooses to upload. Contract: docs/upload-api.md.
export async function POST(request: NextRequest) {
	const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

	const key = keyFromAuthHeader(request.headers.get("authorization"));
	if (!key) return fail(401, "Missing or malformed upload key. Send Authorization: Bearer apt_...");

	const length = Number(request.headers.get("content-length") ?? 0);
	if (length > MAX_BODY_BYTES) return fail(413, "Report too large (2 MB max).");
	const text = await request.text();
	if (text.length > MAX_BODY_BYTES) return fail(413, "Report too large (2 MB max).");

	const admin = createAdminClient();
	const { data: apiKey } = await admin
		.from("api_keys")
		.select("id, workspace_id, created_by, revoked_at, workspaces(plan, subscription_status)")
		.eq("key_hash", hashApiKey(key))
		.maybeSingle();
	if (!apiKey || apiKey.revoked_at) return fail(401, "This upload key is not valid. Create a new one in Settings.");

	const ws = (Array.isArray(apiKey.workspaces) ? apiKey.workspaces[0] : apiKey.workspaces) as {
		plan: string;
		subscription_status: string | null;
	} | null;
	const plan = ws ? effectivePlan(ws, billingOn()) : null;
	if (!plan?.cloudReports) {
		return fail(402, "Uploading reports needs the Pro or Studio plan.");
	}

	let body: unknown;
	try {
		body = JSON.parse(text);
	} catch {
		return fail(400, "Body must be JSON.");
	}
	const parsed = parseUpload(body);
	if (!parsed.ok) return fail(400, parsed.error);

	const since = new Date(Date.now() - 3600_000).toISOString();
	const { count } = await admin
		.from("reports")
		.select("*", { count: "exact", head: true })
		.eq("workspace_id", apiKey.workspace_id)
		.gte("created_at", since);
	if ((count ?? 0) >= MAX_UPLOADS_PER_HOUR) return fail(429, "Too many uploads this hour. Try again later.");

	if (plan.maxReports) {
		const { count: stored, error: countError } = await admin
			.from("reports")
			.select("*", { count: "exact", head: true })
			.eq("workspace_id", apiKey.workspace_id);
		if (countError) return fail(500, "Could not save the report. Try again.");
		if ((stored ?? 0) >= plan.maxReports) {
			return fail(409, `Your account holds ${plan.maxReports} reports and it's full. Delete an old one on the site, then upload again.`);
		}
	}

	const u = parsed.upload;
	const { data: row, error } = await admin
		.from("reports")
		.insert({
			workspace_id: apiKey.workspace_id,
			uploaded_by: apiKey.created_by,
			api_key_id: apiKey.id,
			platform: u.platform,
			game: u.game,
			format_version: u.formatVersion,
			summary: u.summary,
			raw: u.report,
			duration_seconds: u.durationSeconds,
			bot_count: u.botCount,
		})
		.select("id")
		.single();
	if (error || !row) return fail(500, "Could not save the report. Try again.");

	await admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", apiKey.id);
	return NextResponse.json(
		{ id: row.id, url: `${await siteUrl()}/w/${apiKey.workspace_id}/reports/${row.id}` },
		{ status: 201 },
	);
}
