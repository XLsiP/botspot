import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "../../../content";
import { siteUrl } from "@/lib/siteUrl.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import PromptCard from "../PromptCard.tsx";
import Guide from "./Guide.tsx";

export const metadata: Metadata = { title: "Download BotSpot" };

export default async function Download({ params }: { params: Promise<{ ws: string }> }) {
	const ws = await requireWorkspace((await params).ws);
	const home = `/w/${ws.id}`;
	const site = await siteUrl();

	return (
		<>
			<div className="bar">
				<h1>Download BotSpot</h1>
			</div>
			<div className="get">
				<p className="get-lead">
					A small plugin for Roblox Studio. Its bots play your game like brand-new players, then it reports where they
					got stuck. Pick how you want to set it up.
				</p>
				{ws.effective.cloudReports ? null : (
					<p className="notice">
						Uploads need the Pro or Studio plan. <Link href={`${home}/settings#plan`}>See plans</Link>
					</p>
				)}
				<PromptCard ws={ws.id} guide="#by-hand" />

				<h2 id="by-hand">Connect yourself</h2>
				<p className="get-sub">Seven steps, about ten minutes with the bots&apos; run. Go in order, and check each one before the next.</p>
				<Guide ws={ws.id} site={site} />

				<h2>If something goes wrong</h2>
				<div className="get-help">
					<details>
						<summary>The two buttons aren&apos;t in the Plugins tab</summary>
						<p>
							Double-click the word Plugins first: Studio can hide the whole bar under it. Still nothing?
							Check that the file is in the folder from step 2 and not still in Downloads. Then quit Studio completely and
							open it again. Studio only looks for new plugins when it starts.
						</p>
					</details>
					<details>
						<summary>Every button is there twice</summary>
						<p>
							There are two copies in your Plugins folder. Keep the newest and delete the other files that start with
							BotSpot or AIPlaytester, then restart Studio.
						</p>
					</details>
					<details>
						<summary>My reports go to a different space than before</summary>
						<p>
							A plugin your AI installed from the prompt comes with its own key, and uses that instead of the key you had
							in Studio. Reports go to the space where you copied the prompt. To switch back, paste your other key into the
							Upload report window, or make a new one in that space.
						</p>
					</details>
					<details>
						<summary>It says a playtest is already running</summary>
						<p>Press the red Stop button at the top of Studio, then click Run bots again.</p>
					</details>
					<details>
						<summary>It says &quot;No saved report yet&quot;</summary>
						<p>The bots have to finish a run in this same game first. Click Run bots and wait for the report in Output.</p>
					</details>
					<details>
						<summary>It couldn&apos;t reach the site</summary>
						<p>
							Check that Site says <code>{site}</code>. If you said no when Studio asked to allow the connection, open
							Studio&apos;s plugin manager and allow it for BotSpot.
						</p>
					</details>
					<details>
						<summary>My key is gone after a new install</summary>
						<p>
							Studio can forget it when the plugin&apos;s file has a new name. Make a new key in step 5 and paste it once.
						</p>
					</details>
					<details>
						<summary>It says my key is not valid</summary>
						<p>
							Copy the whole key, with <code>apt_</code> at the start. If it was revoked or lost, make a new one in step 5.
						</p>
					</details>
				</div>
				<p className="get-sub">
					Still stuck? <a href={`mailto:${CONTACT_EMAIL}`}>Write to us</a> and say which step you&apos;re on.
				</p>

				<h2>Already have it? How to update</h2>
				<p className="get-sub">
					Download it again and put the new file in your Plugins folder in place of the old one, then restart Studio.
					Keep only one: if the new file is called something like BotSpot&nbsp;(1).rbxm, delete the old one. Did an AI
					set it up? Copy a new prompt and ask it to update BotSpot.
				</p>
			</div>
		</>
	);
}
