import "server-only";
import { newApiKey } from "./apiKeys.ts";
import { createClient, currentUser } from "./supabase/server.ts";

/** Makes an upload key for the signed-in person. The caller has checked they belong to this workspace. */
export async function makeKey(workspaceId: string, name: string): Promise<{ key: string } | { error: string }> {
	const user = await currentUser();
	if (!user) return { error: "Sign in again." };
	const { key, prefix, hash } = newApiKey();
	const supabase = await createClient();
	const { error } = await supabase
		.from("api_keys")
		.insert({ workspace_id: workspaceId, created_by: user.id, name, prefix, key_hash: hash });
	return error ? { error: "Couldn't create the key. Try again." } : { key };
}
