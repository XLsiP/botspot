import Link from "next/link";
import { Icon } from "../../../icons";
import { Mark } from "../../../Logo";
import PlanCard from "../../../PlanCard";
import { billingOn, env } from "@/lib/env.ts";
import { PLANS } from "@/lib/plans.ts";
import { createClient, currentUser } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import { cancelInvite, createTeam, inviteMember, removeMember, revokeKey } from "./actions.ts";
import KeyForm from "./KeyForm.tsx";

// Where the plugin and the browser runner send reports unless told otherwise (Config.luau, web/src/cli.ts).
const UPLOAD_DEFAULT = "https://botspothq.netlify.app";

const day = (iso: string | null) => (iso ? new Date(iso).toUTCString().slice(5, 16) : "never");

export default async function Settings({
	params,
	searchParams,
}: {
	params: Promise<{ ws: string }>;
	searchParams: Promise<{ team?: string; billing?: string }>;
}) {
	const { ws: wsId } = await params;
	const { team: teamMsg, billing } = await searchParams;
	const ws = await requireWorkspace(wsId);
	const user = await currentUser();
	const supabase = await createClient();
	const owner = ws.role === "owner";

	const [{ data: keys }, { data: members }, { data: invites }] = await Promise.all([
		supabase
			.from("api_keys")
			.select("id, name, prefix, created_at, last_used_at, revoked_at")
			.eq("workspace_id", ws.id)
			.order("created_at", { ascending: false }),
		supabase.from("workspace_members").select("user_id, email, role").eq("workspace_id", ws.id).order("joined_at"),
		owner
			? supabase.from("workspace_invites").select("id, email").eq("workspace_id", ws.id).order("created_at")
			: Promise.resolve({ data: [] as { id: string; email: string }[] }),
	]);

	const paid = ws.effective.id !== "free";
	const plan = ws.effective;
	const site = env.siteUrl();
	const canBuy = billingOn();
	const billable = canBuy && (paid || Boolean(ws.stripe_customer_id));
	return (
		<>
			<div className="bar">
				<h1>Settings</h1>
				<span className="muted clip">{ws.name}</span>
			</div>
			<div className="settings">
				<section className="set" aria-labelledby="plan">
					<div className="set-head">
						<h2 id="plan">Plan</h2>
						<p>What this space can do, and what it costs.</p>
					</div>
					<div className="set-body">
						{billing === "success" ? (
							<p className="notice" role="status">
								Thanks! Your plan updates here as soon as Stripe confirms the payment.
							</p>
						) : null}
						{ws.subscription_status === "past_due" ? (
							<p className="notice" role="status">
								The last payment failed.{" "}
								{owner
									? "Update your card in Manage billing to keep this plan."
									: "Ask the owner of this space to update the card."}
							</p>
						) : null}
						<div className={`card current-plan plan-${plan.id}`}>
							<Mark />
							<div className="current-plan-name">
								<h3>{plan.name}</h3>
								<p>
									${plan.priceMonthly} / month
									{paid && ws.current_period_end ? `, renews ${day(ws.current_period_end)}` : ""}
								</p>
							</div>
							{owner && billable ? (
								<form action="/api/billing/portal" method="post">
									<input type="hidden" name="ws" value={ws.id} />
									<button type="submit" className="button secondary small">
										Manage billing
									</button>
								</form>
							) : null}
							<ul>
								{plan.features.map((f) => (
									<li key={f}>{f}</li>
								))}
							</ul>
						</div>
						{canBuy && !owner ? <p className="set-note">Only the owner of this space can change its plan.</p> : null}
						{!canBuy ? <p className="set-note">Paid plans aren't open yet. Everything here is free for now.</p> : null}
						{owner && canBuy && !billable ? (
							<div className="plan-choices">
								{(ws.personal ? [PLANS.pro, PLANS.studio] : [PLANS.studio, PLANS.pro]).map((p) => (
									<PlanCard
										key={p.id}
										plan={p}
										action={
											<form action="/api/billing/checkout" method="post">
												<input type="hidden" name="ws" value={ws.id} />
												<input type="hidden" name="plan" value={p.id} />
												<button type="submit" className="button">
													Subscribe to {p.name}
												</button>
											</form>
										}
									/>
								))}
							</div>
						) : null}
					</div>
				</section>

				<section className="set" aria-labelledby="keys">
					<div className="set-head">
						<h2 id="keys">Upload keys</h2>
						<p>
							A key works like a password for the BotSpot plugin. The plugin isn&apos;t signed in as you, so the key
							tells us which account a report belongs to.
						</p>
						<p>Anyone who has it can upload here, so don&apos;t share it.</p>
					</div>
					<div className="set-body">
						{ws.effective.cloudReports ? null : (
							<p className="notice">Uploads need the Pro or Studio plan. Keys you make now start working after you upgrade.</p>
						)}
						<div className="card">
							<KeyForm ws={ws.id} />
							{keys && keys.length > 0 ? (
								<ul className="rows">
									{keys.map((k) => (
										<li key={k.id} className={k.revoked_at ? "is-revoked" : undefined}>
											<Icon name="key" />
											<div className="row-main">
												<span className="row-title clip">{k.name}</span>
												<span className="row-sub">
													<code>{k.prefix}…</code> Created {day(k.created_at)}.{" "}
													{k.last_used_at ? `Last used ${day(k.last_used_at)}.` : "Never used."}
												</span>
											</div>
											{k.revoked_at ? (
												<span className="tag">Revoked</span>
											) : (
												<form action={revokeKey}>
													<input type="hidden" name="ws" value={ws.id} />
													<input type="hidden" name="id" value={k.id} />
													<button type="submit" className="link-button danger" aria-label={`Revoke ${k.name}`}>
														Revoke
													</button>
												</form>
											)}
										</li>
									))}
								</ul>
							) : (
								<p className="card-empty">No keys yet.</p>
							)}
						</div>
						<div className="card how">
							<h3>Send a report from Roblox Studio</h3>
							<ol className="how-steps">
								<li>
									<strong>Make a key</strong>
									<p>Name it above, click Create key and copy it. You only see the whole key once.</p>
								</li>
								<li>
									<strong>Run the bots</strong>
									<p>
										Open your game in Studio. In the Plugins tab, under BotSpot, click <b>Run bots</b> and wait for
										the report in Output.
									</p>
								</li>
								<li>
									<strong>Upload the report</strong>
									<p>
										Click <b>Upload report</b>, next to Run bots. Check that Site says <code>{site}</code>, paste
										your key and click <b>Upload last report</b>. If Studio asks to allow the connection, allow it.
									</p>
								</li>
								<li>
									<strong>Read it here</strong>
									<p>
										It shows up in <Link href={`/w/${ws.id}/reports`}>Reports</Link>. The plugin remembers your key, so you
										only paste it once.
									</p>
								</li>
							</ol>
							<details>
								<summary>Testing a browser game instead?</summary>
								<p>Make a key the same way. Then run this in the web folder, with your own key and game. On a Mac or Linux:</p>
								<pre>
									<code>
										PLAYTESTER_KEY=apt_… node src/cli.ts path/to/your/game <span>--upload</span>
										{site === UPLOAD_DEFAULT ? "" : ` --site ${site}`}
									</code>
								</pre>
								<p>On Windows, in PowerShell:</p>
								<pre>
									<code>
										$env:PLAYTESTER_KEY=&quot;apt_…&quot;; node src/cli.ts path/to/your/game <span>--upload</span>
										{site === UPLOAD_DEFAULT ? "" : ` --site ${site}`}
									</code>
								</pre>
							</details>
							<details>
								<summary>Lost a key, or shared it by accident?</summary>
								<p>Click Revoke next to it and make a new one. Reports you already uploaded stay here.</p>
							</details>
						</div>
					</div>
				</section>

				<section className="set" aria-labelledby="team">
					<div className="set-head">
						<h2 id="team">Team</h2>
						<p>
							{ws.effective.seats > 1
								? `Everyone here can read every report. Up to ${ws.effective.seats} people.`
								: "The people who can read this space's reports."}
						</p>
					</div>
					<div className="set-body">
						{teamMsg ? (
							<p className="notice" role="status">
								{teamMsg}
							</p>
						) : null}
						<div className="card">
							<ul className="rows">
								{(members ?? []).map((m) => (
									<li key={m.user_id}>
										<span className="avatar" aria-hidden="true">
											{m.email.slice(0, 1).toUpperCase()}
										</span>
										<div className="row-main">
											<span className="row-title clip">{m.email}</span>
											<span className="row-sub">
												{m.role === "owner" ? "Owner" : "Member"}
												{m.user_id === user?.id ? ", you" : ""}
											</span>
										</div>
										{(owner && m.role !== "owner") || (!owner && m.user_id === user?.id) ? (
											<form action={removeMember}>
												<input type="hidden" name="ws" value={ws.id} />
												<input type="hidden" name="user" value={m.user_id} />
												<button type="submit" className="link-button danger">
													{m.user_id === user?.id ? "Leave" : "Remove"}
												</button>
											</form>
										) : null}
									</li>
								))}
								{(invites ?? []).map((i) => (
									<li key={i.id}>
										<span className="avatar is-invited" aria-hidden="true" />
										<div className="row-main">
											<span className="row-title clip">{i.email}</span>
											<span className="row-sub">Invited</span>
										</div>
										<form action={cancelInvite}>
											<input type="hidden" name="ws" value={ws.id} />
											<input type="hidden" name="id" value={i.id} />
											<button type="submit" className="link-button danger">
												Cancel
											</button>
										</form>
									</li>
								))}
							</ul>
							{owner && ws.effective.seats > 1 ? (
								<form action={inviteMember} className="card-form is-last">
									<input type="hidden" name="ws" value={ws.id} />
									<label htmlFor="invite">Invite someone by email</label>
									<input id="invite" name="email" type="email" placeholder="teammate@example.com" required />
									<button type="submit" className="button small">
										Invite
									</button>
								</form>
							) : null}
						</div>
						{canBuy ? (
						<div className="card">
							<form action={createTeam} className="card-form">
								<label htmlFor="team-name">Start a team space</label>
								<p id="team-help">
									It gets its own reports, keys and plan. On Studio, up to {PLANS.studio.seats} people can share it.
									{ws.personal ? " Your personal space stays as it is." : ""}
								</p>
								<input
									id="team-name"
									name="name"
									placeholder="Team name"
									aria-describedby="team-help"
									maxLength={60}
									required
								/>
								<button type="submit" className="button small secondary">
									Create team space
								</button>
							</form>
						</div>
						) : null}
					</div>
				</section>
			</div>
		</>
	);
}
