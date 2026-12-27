import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient, currentUser } from "./supabase/server.ts";
import { billingOn } from "./env.ts";
import { effectivePlan, type Plan } from "./plans.ts";

export type Workspace = {
	id: string;
	name: string;
	personal: boolean;
	plan: string;
	subscription_status: string | null;
	current_period_end: string | null;
	stripe_customer_id: string | null;
};

export type WorkspaceView = Workspace & { effective: Plan; role: "owner" | "member" };

const COLUMNS = "id, name, personal, plan, subscription_status, current_period_end, stripe_customer_id";

export async function myWorkspaces(): Promise<Workspace[]> {
	const supabase = await createClient();
	const { data, error } = await supabase.from("workspaces").select(COLUMNS).order("created_at");
	if (error) throw new Error(`Could not load workspaces: ${error.message}`);
	return data as Workspace[];
}

// The workspace in the URL, checked against the signed-in user's memberships (RLS hides others).
export async function requireWorkspace(id: string): Promise<WorkspaceView> {
	const user = await currentUser();
	if (!user) notFound();
	if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
	const supabase = await createClient();
	const [{ data: ws }, { data: me }] = await Promise.all([
		supabase.from("workspaces").select(COLUMNS).eq("id", id).maybeSingle(),
		supabase.from("workspace_members").select("role").eq("workspace_id", id).eq("user_id", user.id).maybeSingle(),
	]);
	if (!ws || !me) notFound();
	const w = ws as Workspace;
	return { ...w, effective: effectivePlan(w, billingOn()), role: me.role as "owner" | "member" };
}

// Every game with a report in this workspace, A to Z. Cached per request: the sidebar and the page both ask.
export const gameNames = cache(async (ws: string): Promise<string[]> => {
	if (!/^[0-9a-f-]{36}$/i.test(ws)) return [];
	const supabase = await createClient();
	const { data, error } = await supabase.from("reports").select("game").eq("workspace_id", ws).order("game").limit(1000);
	if (error) {
		// Only the game shortcuts depend on this: don't take Settings and billing down with it.
		console.error(`Could not load games: ${error.message}`);
		return [];
	}
	return [...new Set(data.map((g) => g.game as string))];
});
