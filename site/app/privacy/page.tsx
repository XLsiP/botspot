import type { Metadata } from "next";
import { CONTACT_EMAIL } from "../content";
import LegalPage from "../LegalPage";

export const metadata: Metadata = { title: "Privacy: BotSpot", description: "What BotSpot keeps, why, and how to delete it." };

// Every line here describes what the code does. Change the code's data handling, change this page too.
export default function Privacy() {
	return (
		<LegalPage title="Privacy">
			<p>
				The short version: the plugin sends nothing until you click Upload. Our Download button asks
				you to make a free account, and then we keep your sign-in details and any reports you upload. We don&apos;t sell data, show ads or use tracking tools.
			</p>

			<h2>When you run the bots</h2>
			<p>
				The bots run inside Roblox Studio on your computer. Reports are saved in your own place, in a folder called
				PlaytesterReports. We don&apos;t receive them, and we don&apos;t know you ran a test. If you publish or save
				that place to Roblox, the folder goes with it, so delete it first if you don&apos;t want that.
			</p>

			<h2>When you make an account</h2>
			<ul>
				<li>
					<b>Sign-in details.</b> With Google, Discord or GitHub, they give us your ID there, name, picture and
					email address. With a password, we keep your email address and a scrambled copy of the password that
					can&apos;t be turned back into it. We use these to run your account and to answer you if you write to us.
				</li>
				<li>
					<b>Reports you upload.</b> The game name you type, the lines the plugin printed, and the full record of
					what the bots did. Error messages are copied from your game as they are, so they can include names from
					it, sometimes a player&apos;s username.
				</li>
				<li>
					<b>Upload keys.</b> We store a scrambled copy that can&apos;t be turned back into the key, plus when it was
					last used.
				</li>
				<li>
					<b>Cookies.</b> Only the ones that keep you signed in. Your browser also remembers which sign-in button you
					used last, to point it out next time. That stays in your browser.
				</li>
			</ul>

			<h2>Who can see a report</h2>
			<p>
				People in your space, and nobody else, until you create a link. Anyone who has the link can read that
				report without an account. Stop sharing, or delete the report, and the link stops working.
			</p>

			<h2>Companies that help us run BotSpot</h2>
			<ul>
				<li>Supabase stores accounts and reports.</li>
				<li>Netlify runs the website, and like any web host it sees your IP address when you visit.</li>
				<li>Google, Discord or GitHub, if you sign in with their button.</li>
				<li>Google also delivers our sign-in emails.</li>
			</ul>

			<h2>Deleting your data</h2>
			<p>
				You can delete a report on its page at any time. To delete your account and everything in it, or to ask for
				a copy of it, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We keep your data until you
				delete it or ask us to.
			</p>

			<h2>Age</h2>
			<p>
				You must be at least 13 to make an account, or older if your country&apos;s rules say so. If you think a
				younger child has made one, email us and we&apos;ll delete it.
			</p>

			<h2>Changes</h2>
			<p>If this page changes, we&apos;ll change the date at the top.</p>
		</LegalPage>
	);
}
