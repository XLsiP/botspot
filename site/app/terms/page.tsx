import type { Metadata } from "next";
import { CONTACT_EMAIL } from "../content";
import LegalPage from "../LegalPage";

export const metadata: Metadata = { title: "Terms: BotSpot", description: "The rules for using BotSpot." };

export default function Terms() {
	return (
		<LegalPage title="Terms">
			<p>By using the BotSpot plugin or website, you agree to these rules. If you don&apos;t agree, please don&apos;t use them.</p>

			<h2>What you can do</h2>
			<ul>
				<li>Test games you own or have permission to test.</li>
				<li>Use the plugin and your reports for any project, including ones that make money.</li>
			</ul>

			<h2>What you can&apos;t do</h2>
			<ul>
				<li>Run the bots on live servers, with fake accounts, or on a game whose owner hasn&apos;t agreed.</li>
				<li>Break Roblox&apos;s rules with it. Those rules still apply to you.</li>
				<li>Upload anything illegal, or other people&apos;s private information on purpose.</li>
				<li>Attack or overload the site, or get into accounts that aren&apos;t yours.</li>
			</ul>

			<h2>Your account</h2>
			<p>
				You must be at least 13, or older if your country&apos;s rules say so. If you&apos;re under 18, a parent or
				guardian needs to agree to these terms for you. Keep your upload keys private: anyone who has one can upload
				to your account.
			</p>

			<h2>Your reports are yours</h2>
			<p>You own what you upload. We only store and show it so BotSpot can work, including to people you send a link to.</p>

			<h2>What we don&apos;t promise</h2>
			<p>
				BotSpot is an early version and comes as it is. Bots can miss problems, and a clean report doesn&apos;t mean
				your game has none. Save your place before a test. The site may be down sometimes, and we may change or stop
				parts of it. As far as the law allows, we aren&apos;t responsible for losses from using it.
			</p>

			<h2>Ending it</h2>
			<p>You can stop at any time. We may close accounts that break these rules.</p>

			<h2>Not made by Roblox</h2>
			<p>BotSpot is an independent tool. It isn&apos;t made by or affiliated with Roblox Corporation, Google,
				Discord, GitHub or any AI app we name or show the logo of.</p>

			<h2>Questions</h2>
			<p>
				Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
			</p>
		</LegalPage>
	);
}
