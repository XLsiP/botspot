"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import CopyText from "../../../CopyText";
import { DOWNLOAD_URL } from "../../../content";
import { PICTURES } from "../../../Install";
import KeyForm from "../settings/KeyForm.tsx";

type Os = "mac" | "windows";
const never = () => () => {};
const detected = (): Os => (/Windows/.test(navigator.userAgent) ? "windows" : "mac");

function Step({ title, id, see, picture, children }: { title: string; id?: string; see?: ReactNode; picture?: ReactNode; children: ReactNode }) {
	return (
		<li id={id} className={picture ? "has-picture" : undefined}>
			<div className="guide-words">
				<h3>{title}</h3>
				{children}
				{see ? (
					<p className="guide-see">
						<b>You should see:</b> {see}
					</p>
				) : null}
			</div>
			{picture ? (
				<div className="guide-picture" aria-hidden="true">
					{picture}
				</div>
			) : null}
		</li>
	);
}

// A drawn copy of the plugin's upload window (plugin/src/UploadPanel.luau).
function UploadPicture({ site }: { site: string }) {
	return (
		<div className="studio upload-picture">
			<p>Upload report</p>
			<span>Site</span>
			<i>{site}</i>
			<span>Upload key</span>
			<i>apt_…</i>
			<span>Game name</span>
			<i>My game</i>
			<b>Upload last report</b>
		</div>
	);
}

/** Every step from download to the first fix, for one kind of computer at a time. */
export default function Guide({ ws, site }: { ws: string; site: string }) {
	const guess = useSyncExternalStore<Os>(never, detected, () => "mac");
	const [picked, setPicked] = useState<Os | null>(null);
	const os = picked ?? guess;
	const mac = os === "mac";
	return (
		<>
			<fieldset className="guide-os">
				<legend>I&apos;m on</legend>
				{(["mac", "windows"] as const).map((o) => (
					<label key={o} className="pill">
						<input type="radio" name="os" value={o} checked={os === o} onChange={() => setPicked(o)} />
						{o === "mac" ? "Mac" : "Windows"}
					</label>
				))}
			</fieldset>
			<ol className="guide">
				<Step
					title="Download the plugin"
					see={
						<>
							a file called <code>BotSpot.rbxm</code> in your Downloads folder. Don&apos;t open it, you&apos;ll move it next.
						</>
					}
				>
					<a className="button" href={DOWNLOAD_URL} download>
						Download BotSpot
					</a>
				</Step>
				<Step
					title="Put it in Studio's plugins folder"
					picture={PICTURES[1]}
					see={
						<>
							<code>BotSpot.rbxm</code> inside a folder called Plugins.
						</>
					}
				>
					<ol>
						{mac ? (
							<li>
								Open <b>Finder</b> (the blue face in your Dock) and press <kbd>Cmd</kbd> <kbd>Shift</kbd> <kbd>G</kbd>. A
								small box opens.
							</li>
						) : (
							<li>
								Press <kbd>Windows</kbd> <kbd>R</kbd>. A small box called Run opens.
							</li>
						)}
						<li>
							Paste this into the box and press {mac ? "Return" : "Enter"}:
							<CopyText
								key={os}
								text={mac ? "~/Documents/Roblox/Plugins" : "%LOCALAPPDATA%\\Roblox\\Plugins"}
								what="the folder's path"
							/>
						</li>
						<li>
							Drag <code>BotSpot.rbxm</code> from Downloads into the folder that opened.
						</li>
					</ol>
					<details>
						<summary>It says the folder doesn&apos;t exist</summary>
						<p>
							Do the same with <code>{mac ? "~/Documents/Roblox" : "%LOCALAPPDATA%\\Roblox"}</code>, make a new folder
							there called <b>Plugins</b>, and put the file in it.
						</p>
					</details>
				</Step>
				<Step
					title="Restart Roblox Studio"
					see={
						<>
							two buttons in the <b>Plugins</b> tab at the top: <b>Run bots</b> and <b>Upload report</b>.
						</>
					}
				>
					<ol>
						<li>Save your game.</li>
						<li>
							{mac ? (
								<>
									Press <kbd>Cmd</kbd> <kbd>Q</kbd> in Studio. Closing the window isn&apos;t enough.
								</>
							) : (
								"Close every Studio window."
							)}
						</li>
						<li>Open Studio again, and open the game you want to test. A brand-new Baseplate is empty, so there&apos;s nothing to find.</li>
						<li>
							Click the <b>Plugins</b> tab. If nothing shows under it, double-click it: Studio can hide that whole bar.
						</li>
					</ol>
				</Step>
				<Step
					title="Run the bots"
					picture={PICTURES[2]}
					see={
						<>
							lines that start with <code>[BotSpot]</code> in Output. That&apos;s your report.
						</>
					}
				>
					<ol>
						<li>
							Open Output so you can read the report: choose <b>Window</b>, then <b>Output</b>.
							{mac ? " The Window menu is at the very top of your screen." : ""}
						</li>
						<li>
							In the <b>Plugins</b> tab, click <b>Run bots</b>.
						</li>
						<li>If Studio asks to let BotSpot change scripts, allow it. That&apos;s how the bots get in, and they&apos;re taken out after the run.</li>
						<li>Leave Studio alone while the bots play. It takes about 3 to 5 minutes.</li>
					</ol>
				</Step>
				<Step id="make-key" title="Make your upload key" see="a key that starts with apt_. You only see it once, so copy it now.">
					<p>It works like a password that tells BotSpot which account a report belongs to. Don&apos;t share it.</p>
					<div className="card">
						<KeyForm ws={ws} />
					</div>
				</Step>
				<Step
					title="Upload the report"
					picture={<UploadPicture site={site} />}
					see={
						<>
							<b>Uploaded</b> and a link, at the bottom of that window.
						</>
					}
				>
					<ol>
						<li>
							Back in Studio, click <b>Upload report</b>, next to Run bots. A small window opens.
						</li>
						<li>
							Check that Site says this. If it doesn&apos;t, paste it in:
							<CopyText text={site} what="the site's address" />
						</li>
						<li>Paste your key. Studio remembers it, so you only do this once.</li>
						<li>
							Check the game&apos;s name and click <b>Upload last report</b>. If Studio asks to allow the connection, allow it.
						</li>
					</ol>
				</Step>
				<Step title="Fix the first problem">
					<p>
						Open your <Link href={`/w/${ws}`}>Overview</Link>. It says what to fix first. Click <b>Copy for AI</b> there and
						paste it into the AI you build with, or fix it yourself. Then run the bots again to see if it helped.
					</p>
				</Step>
			</ol>
		</>
	);
}
