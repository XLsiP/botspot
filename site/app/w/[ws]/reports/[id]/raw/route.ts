import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server.ts";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ ws: string; id: string }> }) {
	const { ws, id } = await params;
	const supabase = await createClient();
	const { data } = await supabase.from("reports").select("raw, game").eq("workspace_id", ws).eq("id", id).maybeSingle();
	if (!data) return NextResponse.json({ error: "Report not found." }, { status: 404 });
	const name = String(data.game).replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 60) || "report";
	return new NextResponse(JSON.stringify(data.raw, null, 2), {
		headers: {
			"content-type": "application/json; charset=utf-8",
			"content-disposition": `attachment; filename="${name}-${id.slice(0, 8)}.json"`,
			"x-content-type-options": "nosniff",
		},
	});
}
