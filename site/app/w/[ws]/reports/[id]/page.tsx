import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import { deleteReport } from "../../settings/actions.ts";

export default async function ReportPage({ params }: { params: Promise<{ ws: string; id: string }> }) {
	const { ws, id } = await params;
	await requireWorkspace(ws);
	if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
	const supabase = await createClient();
	const { data: r } = await supabase
		.from("reports")
		.select("id, platform, game, summary, format_version, duration_seconds, bot_count, created_at")
		.eq("workspace_id", ws)
		.eq("id", id)
		.maybeSingle();
	if (!r) notFound();

	// Earlier runs of the same game, for the history strip.
	const { data: history } = await supabase
		.from("reports")
		.select("id, created_at")
		.eq("workspace_id", ws)
		.eq("game", r.game)
		.order("created_at", { ascending: false })
		.limit(20);

	const summary = r.summary as string[];
	return (
		<section>
			<p>
				<Link href={`/w/${ws}?game=${encodeURIComponent(r.game)}`}>All reports for {r.game}</Link>
			</p>
			<h1 className="page-title">{r.game}</h1>
			<p className="muted">
				{r.platform === "roblox" ? "Roblox" : "Web"} report, uploaded{" "}
				<time dateTime={r.created_at}>{new Date(r.created_at).toUTCString()}</time>
				{r.format_version != null ? `, format v${r.format_version}` : ""}
			</p>

			{/* Lines are exactly what the plugin printed. Rendered as text: they contain game data. */}
			<div className="output report-output">
				<div className="output-bar">Output</div>
				<ul>
					{summary.map((line, i) => (
						<li key={i} style={{ whiteSpace: "pre-wrap" }}>
							{line}
						</li>
					))}
				</ul>
			</div>

			{history && history.length > 1 ? (
				<>
					<h2 className="sub-title">Earlier runs of this game</h2>
					<ol className="history">
						{history.map((h) => (
							<li key={h.id}>
								{h.id === r.id ? (
									<strong>{new Date(h.created_at).toUTCString().slice(5, 22)} (this one)</strong>
								) : (
									<Link href={`/w/${ws}/reports/${h.id}`}>{new Date(h.created_at).toUTCString().slice(5, 22)}</Link>
								)}
							</li>
						))}
					</ol>
				</>
			) : null}

			<div className="actions">
				<a className="button secondary" href={`/w/${ws}/reports/${r.id}/raw`}>
					Download raw report (JSON)
				</a>
				<form action={deleteReport}>
					<input type="hidden" name="ws" value={ws} />
					<input type="hidden" name="id" value={r.id} />
					<button type="submit" className="link-button danger">
						Delete this report
					</button>
				</form>
			</div>
		</section>
	);
}
