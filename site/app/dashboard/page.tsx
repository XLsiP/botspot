import { redirect } from "next/navigation";
import { homePath } from "./homePath.ts";

export default async function Dashboard() {
	redirect(await homePath());
}
