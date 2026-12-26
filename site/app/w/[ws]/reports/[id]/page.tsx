import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "../../../../icons";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import { readable } from "@/lib/readable.ts";
import { deleteReport } from "../../settings/actions.ts";
import ReportView from "./ReportView.tsx";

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
	const when = (iso: string) => `${new Date(iso).toUTCString().slice(5, 22)} UTC`;
	return (
		<>
			<div className="bar">
				<Link href={`/w/${ws}`}>Reports</Link>
				<span className="crumb-sep">/</span>
				<Link className="clip" href={`/w/${ws}?game=${encodeURIComponent(r.game)}`}>
					{r.game}
				</Link>
			</div>
			<div className="doc">
				<span className="tile">
					<Icon name="game" />
				</span>
				<h1>{r.game}</h1>
				<ul className="facts">
					<li>{r.platform === "roblox" ? "Roblox" : "Web"}</li>
					{r.bot_count != null ? <li>{r.bot_count === 1 ? "1 bot" : `${r.bot_count} bots`}</li> : null}
					{r.duration_seconds != null ? <li>{Math.round(r.duration_seconds)} seconds</li> : null}
					<li>
						Uploaded <time dateTime={r.created_at}>{when(r.created_at)}</time>
					</li>
					{r.format_version != null ? <li>Format v{r.format_version}</li> : null}
				</ul>

				<ReportView report={readable(summary, r.game)} lines={summary} />

				<div className="actions">
					<a className="button secondary small" href={`/w/${ws}/reports/${r.id}/raw`}>
						Download full data (JSON)
					</a>
					<form action={deleteReport}>
						<input type="hidden" name="ws" value={ws} />
						<input type="hidden" name="id" value={r.id} />
						<button type="submit" className="link-button danger">
							Delete this report
						</button>
					</form>
				</div>

				{history && history.length > 1 ? (
					<>
						<h2>Runs of this game</h2>
						<ol className="history">
							{history.map((h) => (
								<li key={h.id}>
									<Link href={`/w/${ws}/reports/${h.id}`} aria-current={h.id === r.id ? "page" : undefined}>
										{when(h.created_at)}
										{h.id === r.id ? <span className="muted">This report</span> : null}
									</Link>
								</li>
							))}
						</ol>
						{history.some((h) => h.id === r.id) && history.at(-1)!.id !== r.id ? (
							<p className="actions compare-link">
								<Link className="button secondary small" href={`/w/${ws}/compare?game=${encodeURIComponent(r.game)}&from=${r.id}`}>
									Compare with earlier tests
								</Link>
								<span className="muted">Use this if it was the first test after a fix.</span>
							</p>
						) : null}
					</>
				) : null}
			</div>
		</>
	);
}
