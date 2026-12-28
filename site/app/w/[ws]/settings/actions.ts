"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { newApiKey } from "@/lib/apiKeys.ts";
import { billingOn, env } from "@/lib/env.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";
import { createClient, currentUser } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export type KeyState = { key?: string; error?: string };

export async function createKey(_prev: KeyState, form: FormData): Promise<KeyState> {
	const ws = await requireWorkspace(str(form, "ws"));
	const user = await currentUser();
	const name = str(form, "name").slice(0, 60) || "Upload key";
	if (!user) return { error: "Sign in again." };
	const { key, prefix, hash } = newApiKey();
	const supabase = await createClient();
	const { error } = await supabase
		.from("api_keys")
		.insert({ workspace_id: ws.id, created_by: user.id, name, prefix, key_hash: hash });
	if (error) return { error: "Couldn't create the key. Try again." };
	revalidatePath(`/w/${ws.id}/settings`);
	return { key };
}

export async function revokeKey(form: FormData) {
	const ws = await requireWorkspace(str(form, "ws"));
	const supabase = await createClient();
	const { error } = await supabase
		.from("api_keys")
		.update({ revoked_at: new Date().toISOString() })
		.eq("workspace_id", ws.id)
		.eq("id", str(form, "id"));
	if (error) throw new Error(`Could not revoke the key: ${error.message}`);
	revalidatePath(`/w/${ws.id}/settings`);
}

export async function deleteReport(form: FormData) {
	const ws = await requireWorkspace(str(form, "ws"));
	const supabase = await createClient();
	const { error } = await supabase.from("reports").delete().eq("workspace_id", ws.id).eq("id", str(form, "id"));
	if (error) throw new Error(`Could not delete the report: ${error.message}`);
	revalidatePath(`/w/${ws.id}`, "layout"); // the sidebar lists games that still have reports
	redirect(`/w/${ws.id}/reports`);
}

export async function inviteMember(form: FormData) {
	const ws = await requireWorkspace(str(form, "ws"));
	const back = (msg: string) => redirect(`/w/${ws.id}/settings?team=${encodeURIComponent(msg)}#team`);
	const user = await currentUser();
	if (!user || ws.role !== "owner") back("Only the owner can invite people.");
	const email = str(form, "email").toLowerCase();
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) back("Enter a valid email address.");

	const admin = createAdminClient();
	const [{ count: members }, { count: invites }] = await Promise.all([
		admin.from("workspace_members").select("*", { count: "exact", head: true }).eq("workspace_id", ws.id),
		admin.from("workspace_invites").select("*", { count: "exact", head: true }).eq("workspace_id", ws.id),
	]);
	if ((members ?? 0) + (invites ?? 0) >= ws.effective.seats) {
		back(`Your plan has ${ws.effective.seats} seat${ws.effective.seats === 1 ? "" : "s"}, and they're all taken.`);
	}
	const { error } = await admin
		.from("workspace_invites")
		.upsert({ workspace_id: ws.id, email, invited_by: user!.id }, { onConflict: "workspace_id,email" });
	if (error) back("Couldn't save the invite. Try again.");

	// New people get an email that creates their account; the sign-up trigger adds them to the team.
	// People who already have an account join the next time they sign in.
	const { error: mailError } = await admin.auth.admin.inviteUserByEmail(email, {
		redirectTo: `${env.siteUrl()}/auth/confirm?next=${encodeURIComponent(`/w/${ws.id}`)}`,
	});
	if (!mailError) back(`Invited ${email}. They'll get an email to join.`);
	back(
		mailError?.code === "email_exists"
			? `Invited ${email}. They already have an account, so they'll join next time they sign in.`
			: `Invited ${email}, but the email didn't send. Ask them to sign in at this site with that address to join.`,
	);
}

export async function cancelInvite(form: FormData) {
	const ws = await requireWorkspace(str(form, "ws"));
	const supabase = await createClient();
	await supabase.from("workspace_invites").delete().eq("workspace_id", ws.id).eq("id", str(form, "id"));
	revalidatePath(`/w/${ws.id}/settings`);
}

export async function removeMember(form: FormData) {
	const ws = await requireWorkspace(str(form, "ws"));
	const supabase = await createClient();
	const user = await currentUser();
	const target = str(form, "user");
	const { error } = await supabase.from("workspace_members").delete().eq("workspace_id", ws.id).eq("user_id", target);
	if (error) throw new Error(`Could not remove the member: ${error.message}`);
	if (target === user?.id) redirect("/dashboard");
	revalidatePath(`/w/${ws.id}/settings`);
}

export async function createTeam(form: FormData) {
	const user = await currentUser();
	if (!user) redirect("/login");
	if (!billingOn()) throw new Error("Team spaces open when paid plans do.");
	const name = str(form, "name").slice(0, 60) || "My team";
	const admin = createAdminClient();
	const { count } = await admin
		.from("workspace_members")
		.select("*", { count: "exact", head: true })
		.eq("user_id", user.id)
		.eq("role", "owner");
	if ((count ?? 0) >= 5) throw new Error("You can own at most 5 spaces.");
	const { data, error } = await admin
		.from("workspaces")
		.insert({ name, created_by: user.id })
		.select("id")
		.single();
	if (error || !data) throw new Error(`Could not create the team: ${error?.message}`);
	const { error: memberError } = await admin
		.from("workspace_members")
		.insert({ workspace_id: data.id, user_id: user.id, role: "owner", email: user.email.toLowerCase() });
	if (memberError) throw new Error(`Could not add you to the team: ${memberError.message}`);
	redirect(`/w/${data.id}/settings#plan`);
}
