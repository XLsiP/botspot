import PlanCard from "../../../PlanCard";
import { PLANS } from "@/lib/plans.ts";
import { createClient, currentUser } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import { cancelInvite, createTeam, inviteMember, removeMember, revokeKey } from "./actions.ts";
import KeyForm from "./KeyForm.tsx";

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
	return (
		<>
			<div className="bar">
				<h1>Settings</h1>
				<span className="muted clip">{ws.name}</span>
			</div>
			<nav className="pills" aria-label="Settings sections">
				<a className="pill" href="#plan">
					Plan
				</a>
				<a className="pill" href="#keys">
					Upload keys
				</a>
				<a className="pill" href="#team">
					Team
				</a>
			</nav>
			<div className="doc settings">

			<h2 id="plan">
				Plan
			</h2>
			{billing === "success" ? (
				<p className="notice">Thanks! Your plan updates here as soon as Stripe confirms the payment.</p>
			) : null}
			<p>
				<strong>{ws.effective.name}</strong>
				{paid && ws.current_period_end ? `, renews ${day(ws.current_period_end)}` : ""}
				{ws.subscription_status === "past_due" ? ". The last payment failed; update your card to keep it." : ""}
			</p>
			{owner ? (
				paid || ws.stripe_customer_id ? (
					<form action="/api/billing/portal" method="post">
						<input type="hidden" name="ws" value={ws.id} />
						<button type="submit" className="button secondary small">
							Manage billing
						</button>
					</form>
				) : (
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
				)
			) : (
				<p className="muted">Only the owner of this space can change its plan.</p>
			)}

			<h2 id="keys">
				Upload keys
			</h2>
			<p className="muted">
				The Studio plugin and the web runner use a key to upload reports to this space. Anyone with the key can
				upload here, so keep it private and revoke it if it leaks.
				{ws.effective.cloudReports ? "" : " Uploads need the Pro or Studio plan."}
			</p>
			<KeyForm ws={ws.id} />
			<ul className="muted how-to-upload">
				<li>
					<strong>Studio:</strong> click <em>Upload report</em> in the AI Playtester toolbar, paste the key, then{" "}
					<em>Upload last report</em>.
				</li>
				<li>
					<strong>Web runner:</strong> <code>PLAYTESTER_KEY=apt_… node src/cli.ts your-game --upload</code>
				</li>
			</ul>
			{keys && keys.length > 0 ? (
				<div className="table-wrap">
				<table className="table">
					<thead>
						<tr>
							<th>Name</th>
							<th>Key</th>
							<th>Created</th>
							<th>Last used</th>
							<th />
						</tr>
					</thead>
					<tbody>
						{keys.map((k) => (
							<tr key={k.id} className={k.revoked_at ? "revoked" : undefined}>
								<td>{k.name}</td>
								<td>
									<code>{k.prefix}…</code>
								</td>
								<td>{day(k.created_at)}</td>
								<td>{day(k.last_used_at)}</td>
								<td>
									{k.revoked_at ? (
										"Revoked"
									) : (
										<form action={revokeKey}>
											<input type="hidden" name="ws" value={ws.id} />
											<input type="hidden" name="id" value={k.id} />
											<button type="submit" className="link-button danger">
												Revoke
											</button>
										</form>
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
				</div>
			) : null}

			<h2 id="team">
				Team
			</h2>
			{teamMsg ? <p className="notice">{teamMsg}</p> : null}
			<ul className="members">
				{(members ?? []).map((m) => (
					<li key={m.user_id}>
						<span>
							{m.email}
							{m.role === "owner" ? " (owner)" : ""}
							{m.user_id === user?.id ? " (you)" : ""}
						</span>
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
						<span className="muted">{i.email} (invited)</span>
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
				<form action={inviteMember} className="inline-form">
					<input type="hidden" name="ws" value={ws.id} />
					<label htmlFor="invite">Invite by email</label>
					<input id="invite" name="email" type="email" required />
					<button type="submit" className="button small">
						Invite
					</button>
				</form>
			) : (
				<p className="muted">The Studio plan lets up to {PLANS.studio.seats} people share one space.</p>
			)}

			<h2>New team space</h2>
			<p className="muted">
				A separate space for a team, with its own reports, keys and Studio plan. Your personal space stays as it is.
			</p>
			<form action={createTeam} className="inline-form">
				<label htmlFor="team-name">Team name</label>
				<input id="team-name" name="name" maxLength={60} required />
				<button type="submit" className="button small secondary">
					Create team space
				</button>
			</form>
			</div>
		</>
	);
}
