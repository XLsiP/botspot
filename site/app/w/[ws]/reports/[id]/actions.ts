"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

export type ShareState = { error?: string };

const UUID = /^[0-9a-f-]{36}$/i;

// Both run as the signed-in user, so the database rules decide whose reports can be shared.
export async function startSharing(ws: string, id: string): Promise<ShareState> {
	await requireWorkspace(ws);
	if (!UUID.test(id)) return { error: "Couldn't make the link. Refresh the page and try again." };
	const supabase = await createClient();
	// A teammate may have shared it a moment ago: keep their link.
	const { error } = await supabase
		.from("report_shares")
		.upsert({ report_id: id }, { onConflict: "report_id", ignoreDuplicates: true });
	if (error) {
		console.error(`Could not share report ${id}: ${error.message}`);
		return { error: "Couldn't make the link. Try again." };
	}
	revalidatePath(`/w/${ws}/reports/${id}`);
	return {};
}

export async function stopSharing(ws: string, id: string): Promise<ShareState> {
	await requireWorkspace(ws);
	if (!UUID.test(id)) return { error: "Couldn't stop sharing. Refresh the page and try again." };
	const supabase = await createClient();
	const { error } = await supabase.from("report_shares").delete().eq("report_id", id);
	if (error) {
		console.error(`Could not stop sharing report ${id}: ${error.message}`);
		return { error: "Couldn't stop sharing, so the link still works. Try again." };
	}
	revalidatePath(`/w/${ws}/reports/${id}`);
	return {};
}
