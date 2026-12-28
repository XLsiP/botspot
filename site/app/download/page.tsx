import { redirect } from "next/navigation";
import { cloudConfigured } from "@/lib/env.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import { DOWNLOAD_URL } from "../content";
import { homePath } from "../dashboard/homePath.ts";

// Where every Download button leads, and where signing in from one comes back to.
export default async function Download() {
	if (!cloudConfigured()) redirect(DOWNLOAD_URL);
	if (!(await currentUser())) redirect("/login?next=/download");
	redirect(`${await homePath()}/download`);
}
