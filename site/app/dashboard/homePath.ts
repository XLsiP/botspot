import "server-only";
import { myWorkspaces } from "@/lib/workspaces.ts";

// The signed-in user's personal space (or their first team).
export async function homePath(): Promise<string> {
	const list = await myWorkspaces();
	const home = list.find((w) => w.personal) ?? list[0];
	if (!home) throw new Error("No workspace found for this account.");
	return `/w/${home.id}`;
}
