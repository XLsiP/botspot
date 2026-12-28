"use server";

import { revalidatePath } from "next/cache";
import { makeKey } from "@/lib/makeKey.ts";
import { setupPrompt } from "@/lib/setupPrompt.ts";
import { siteUrl } from "@/lib/siteUrl.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

/** Makes a key and returns the prompt that carries it. The key can't be shown again, so neither can the prompt. */
export async function createSetupPrompt(workspaceId: string): Promise<{ prompt: string } | { error: string }> {
	const ws = await requireWorkspace(String(workspaceId));
	const made = await makeKey(ws.id, "AI setup prompt");
	if ("error" in made) return made;
	revalidatePath(`/w/${ws.id}/settings`);
	return { prompt: setupPrompt({ site: await siteUrl(), key: made.key }) };
}
