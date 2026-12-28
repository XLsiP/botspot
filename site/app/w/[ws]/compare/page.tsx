import Link from "next/link";
import { notFound } from "next/navigation";
import { compare, pickSides, type Group, type Mark, type Problem, type Side, type Test } from "@/lib/compare.ts";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

const NEWEST = 20;
const when = (iso: string) => `${new Date(iso).toUTCString().slice(5, 22)} UTC`;
const tests = (n: number) => `${n} ${n === 1 ? "test" : "tests"}`;

const GROUPS: [Group, string, string][] = [
	["fixed", "Looks fixed", "These came up often enough before the fix that luck alone is unlikely to hide them now."],
	["maybe", "Not seen since, could be luck", "No test after the fix had these, but that isn't proof yet."],
	["still", "Still there", "These came up both before and after the fix."],
	["new", "Only after the fix", "No test before the fix had these."],
	["unclear", "Can't tell yet", "The tests on one side couldn't check for these."],
];
const SIDES: [Side, string][] = [
	["before", "Before"],
	["after", "After"],
	["out", "Leave out"],
];

type Row = Test & { platform: string; created_at: string };

function Marks({ label, marks }: { label: string; marks: Mark[] }) {
	const seen = marks.filter((m) => m === "seen").length;
	const blind = marks.filter((m) => m === "unknown").length;
	const could = marks.length - blind;
	return (
		<div className="marks">
			<dt>{label}</dt>
			<dd>
				<span className="dots" aria-hidden="true">
					{marks.map((m, i) => (
						<i key={i} className={m} />
					))}
				</span>
				{could > 0 ? `${seen} of ${tests(could)}` : ""}
				{could > 0 && blind > 0 ? ", " : ""}
				{blind > 0 ? `${blind} couldn't check` : ""}
				{marks.length === 0 ? "Only copies of other tests" : ""}
			</dd>
		</div>
	);
}

// Titles and details hold text from the game, so they are only ever rendered as text.
function Card({ p }: { p: Problem }) {
	return (
		<li className="finding compared">
			<h3>{p.title}</h3>
			<p className="muted">{p.detail}</p>
			<dl>
				<Marks label="Before" marks={p.before} />
				<Marks label="After" marks={p.after} />
			</dl>
			{p.note ? <p>{p.note}</p> : null}
		</li>
	);
}

export default async function ComparePage({
	params,
	searchParams,
}: {
	params: Promise<{ ws: string }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const { ws } = await params;
	const query = await searchParams;
	await requireWorkspace(ws);
	const game = query.game;
	if (typeof game !== "string") notFound();

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("reports")
		.select("id, platform, summary, created_at")
		.eq("workspace_id", ws)
		.eq("game", game)
		.order("created_at", { ascending: false })
		.limit(NEWEST);
	if (error) throw new Error(`Could not load reports: ${error.message}`);
	const found = data as Row[];
	if (found.length === 0) notFound();

	// A Roblox game and a web game can share a name. Their tests can't be compared.
	const platform = (found.find((r) => r.id === query.from || typeof query[r.id] === "string") ?? found[0]!).platform;
	const rows = found.filter((r) => r.platform === platform);
	const sides = pickSides(rows.map((r) => r.id), query, query.from);
	const on = (side: Side) => rows.filter((r) => sides.get(r.id) === side).reverse();
	const [before, after] = [on("before"), on("after")];
	const ready = before.length > 0 && after.length > 0;
	const result = ready ? compare(before, after) : null;

	return (
		<>
			<div className="bar">
				<Link href={`/w/${ws}/reports`}>Reports</Link>
				<span className="crumb-sep">/</span>
				<Link className="clip" href={`/w/${ws}/reports?game=${encodeURIComponent(game)}`}>
					{game}
				</Link>
				<span className="crumb-sep">/</span>
				<span>Compare</span>
			</div>
			<div className="doc">
				<h1>Before and after your fix</h1>
				{result ? (
					<>
						<p className="facts">
							{tests(before.length)} before, {tests(after.length)} after. The first test after the fix was uploaded{" "}
							{when(after[0]!.created_at)}.
						</p>
						<p className="verdict">{result.verdict}</p>
						{result.notes.length > 0 ? (
							<ul className="bot-notes compare-notes">
								{result.notes.map((note) => (
									<li key={note}>{note}</li>
								))}
							</ul>
						) : null}
					</>
				) : (
					<p className="verdict">
						{rows.length < 2
							? "There is only one test of this game so far. Fix something, run the bots again and upload that report too."
							: "Pick at least one test from before your fix and one from after."}
					</p>
				)}

				{rows.length > 1 ? (
					<details className="fold" open={!ready}>
						<summary>Choose which tests to compare</summary>
						<form className="picker">
							<input type="hidden" name="game" value={game} />
							<p className="muted">
								BotSpot can&apos;t know when you made your fix, so tell it here. These are the newest{" "}
								{tests(rows.length)}, by upload time.
							</p>
							{rows.map((r) => (
								<fieldset key={r.id}>
									<legend>
										<Link href={`/w/${ws}/reports/${r.id}`}>{when(r.created_at)}</Link>
									</legend>
									{SIDES.map(([side, label]) => (
										<label key={side}>
											<input type="radio" name={r.id} value={side} defaultChecked={sides.get(r.id) === side} />
											{label}
										</label>
									))}
								</fieldset>
							))}
							<button type="submit" className="button small">
								Compare
							</button>
						</form>
					</details>
				) : null}

				{result
					? GROUPS.map(([group, title, about]) => {
							const list = result.problems.filter((p) => p.group === group);
							if (list.length === 0) return null;
							return (
								<section key={group}>
									<h2>{title}</h2>
									<p className="muted about">{about}</p>
									<ol className="findings">
										{list.map((p, i) => (
											<Card key={i} p={p} />
										))}
									</ol>
								</section>
							);
						})
					: null}

				{result ? (
					<>
						<h2>Not compared</h2>
						<ul className="bot-notes">
							<li>
								Things only some runs reached, coins and other stats, and errors from Roblox&apos;s own scripts. Open a
								report to see them.
							</li>
							{result.other.map((line, i) => (
								<li key={i}>{line}</li>
							))}
						</ul>
					</>
				) : null}
			</div>
		</>
	);
}
