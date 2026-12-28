import Link from "next/link";
import { notFound } from "next/navigation";
import { shareUrl } from "@/lib/share.ts";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import { readable } from "@/lib/readable.ts";
import { siteUrl } from "@/lib/siteUrl.ts";
import { deleteReport } from "../../settings/actions.ts";
import ReportView, { ReportHead, when } from "./ReportView.tsx";
import ShareReport from "./ShareReport.tsx";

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

	// Earlier runs of the same game, for the history strip, and this report's link if it has one.
	const [{ data: history }, { data: share, error: shareError }] = await Promise.all([
		supabase
			.from("reports")
			.select("id, created_at")
			.eq("workspace_id", ws)
			.eq("game", r.game)
			.order("created_at", { ascending: false })
			.limit(20),
		supabase.from("report_shares").select("token").eq("report_id", id).maybeSingle(),
	]);
	// Sharing is an extra: the report still opens without it.
	if (shareError) console.error(`Could not load sharing for report ${id}: ${shareError.message}`);

	const summary = r.summary as string[];
	return (
		<>
			<div className="bar">
				<Link href={`/w/${ws}/reports`}>Reports</Link>
				<span className="crumb-sep">/</span>
				<Link className="clip" href={`/w/${ws}/reports?game=${encodeURIComponent(r.game)}`}>
					{r.game}
				</Link>
				{/* The card is at the end of the report, which can be a long way down on a phone. */}
				<a className="button secondary small bar-send" href="#share">
					Send
				</a>
			</div>
			<div className="doc">
				<ReportHead r={r} />

				<ReportView report={readable(summary, r.game)} lines={summary} />

				{shareError ? (
					<p className="notice" role="status">
						Sharing didn&apos;t load, so this page can&apos;t tell if the report has a link. Refresh to try again.
					</p>
				) : (
					<ShareReport ws={ws} id={r.id} game={r.game} url={share ? shareUrl(await siteUrl(), share.token) : null} />
				)}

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
