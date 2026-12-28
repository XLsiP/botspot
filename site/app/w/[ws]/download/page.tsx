import type { Metadata } from "next";
import Link from "next/link";
import { DOWNLOAD_URL } from "../../../content";
import { InstallSteps } from "../../../Install";
import { requireWorkspace } from "@/lib/workspaces.ts";

export const metadata: Metadata = { title: "Download BotSpot" };

export default async function Download({ params }: { params: Promise<{ ws: string }> }) {
	const ws = await requireWorkspace((await params).ws);
	const home = `/w/${ws.id}`;

	return (
		<>
			<div className="bar">
				<h1>Download BotSpot</h1>
			</div>
			<div className="get">
				<p className="get-lead">
					A small plugin for Roblox Studio. Its bots play your game like brand-new players, then it reports where they
					got stuck.
				</p>
				<a className="button" href={DOWNLOAD_URL} download>
					Download BotSpot
				</a>

				<h2>Install in two minutes</h2>
				<InstallSteps />

				<h2>Then connect your game</h2>
				<p className="muted">Upload a report and it stays here, with every test of your game in one place.</p>
				{ws.effective.cloudReports ? null : (
					<p className="notice">
						Uploads need the Pro or Studio plan. <Link href={`${home}/settings#plan`}>See plans</Link>
					</p>
				)}
				<ol className="how-steps">
					<li>
						<strong>Make an upload key</strong>
						<p>
							Create one in <Link href={`${home}/settings#keys`}>Settings</Link> and copy it. It tells BotSpot which
							account your reports belong to.
						</p>
					</li>
					<li>
						<strong>Run the bots</strong>
						<p>
							Open your game in Studio. In the Plugins tab, click <b>Run bots</b> and wait for the report in Output.
						</p>
					</li>
					<li>
						<strong>Upload the report</strong>
						<p>
							Click <b>Upload report</b>, next to Run bots. Paste your key and click <b>Upload last report</b>. If
							Studio asks to allow the connection, allow it.
						</p>
					</li>
				</ol>

				<h2>Already have it? How to update</h2>
				<p className="muted">
					Download it again and put the new file in your Plugins folder in place of the old one, then restart Studio.
					Keep only one: if the new file is called something like BotSpot&nbsp;(1).rbxm, delete the old one.
				</p>
			</div>
		</>
	);
}
