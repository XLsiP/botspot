import { redirect } from "next/navigation";
import { myWorkspaces } from "@/lib/workspaces.ts";

// /dashboard goes to the user's personal space (or their first team).
export default async function Dashboard() {
	const list = await myWorkspaces();
	const home = list.find((w) => w.personal) ?? list[0];
	if (!home) throw new Error("No workspace found for this account.");
	redirect(`/w/${home.id}`);
}
