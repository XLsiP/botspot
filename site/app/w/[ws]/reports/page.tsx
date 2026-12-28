import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "../../../Logo";
import { createClient } from "@/lib/supabase/server.ts";
import { readable } from "@/lib/readable.ts";
import { gameNames, requireWorkspace } from "@/lib/workspaces.ts";
import { ago } from "./ago.ts";

export const metadata: Metadata = { title: "Reports: BotSpot" };

const PAGE = 50;

type Row = {
	id: string;
	platform: string;
	game: string;
	summary: string[];
	duration_seconds: number | null;
	bot_count: number | null;
	created_at: string;
};

export default async function Reports({
	params,
	searchParams,
}: {
	params: Promise<{ ws: string }>;
	searchParams: Promise<{ game?: string; page?: string }>;
}) {
	const { ws } = await params;
	const { game, page } = await searchParams;
	const workspace = await requireWorkspace(ws);
	const supabase = await createClient();
	const pageNo = Math.max(0, Number(page ?? 0) || 0);

	let query = supabase
		.from("reports")
		.select("id, platform, game, summary, duration_seconds, bot_count, created_at", { count: "exact" })
		.eq("workspace_id", ws)
		.order("created_at", { ascending: false })
		.range(pageNo * PAGE, pageNo * PAGE + PAGE - 1);
	if (game) query = query.eq("game", game);
	const [{ data, count, error }, games] = await Promise.all([query, gameNames(ws)]);
	if (error) throw new Error(`Could not load reports: ${error.message}`);
	const rows = (data ?? []) as Row[];

	const upgrade = !workspace.effective.cloudReports && rows.length === 0;

	return (
		<>
			<div className="bar">
				<h1>{game && rows.length > 0 ? game : "Reports"}</h1>
				{count ? <span className="muted">{count === 1 ? "1 report" : `${count} reports`}</span> : null}
				{game && (count ?? 0) > 1 ? (
					<Link className="button secondary small" aria-label="Compare before and after a fix" href={`/w/${ws}/compare?game=${encodeURIComponent(game)}`}>
						Compare
					</Link>
				) : null}
			</div>
			{games.length > 1 ? (
				<nav className="pills report-pills" aria-label="Filter by game">
					<Link className="pill" href={`/w/${ws}/reports`} aria-current={game ? undefined : "page"}>
						All games
					</Link>
					{games.map((g) => (
						<Link
							key={g}
							className="pill"
							href={`/w/${ws}/reports?game=${encodeURIComponent(g)}`}
							aria-current={g === game ? "page" : undefined}
						>
							{g}
						</Link>
					))}
				</nav>
			) : null}

			{upgrade ? (
				<div className="empty">
					<Mark />
					<h2>Keep your reports here</h2>
					<p>
						On the Free plan, reports stay on your computer. Upgrade to Pro to upload them here and keep the
						history of every run.
					</p>
					<Link className="button" href={`/w/${ws}/settings#plan`}>
						See plans
					</Link>
				</div>
			) : rows.length === 0 && (game || pageNo > 0) ? (
				<div className="empty">
					<Mark />
					<h2>{game ? "No reports for this game" : "Nothing on this page"}</h2>
					<p>They may have been deleted.</p>
					<Link className="button secondary" href={`/w/${ws}/reports`}>
						See all reports
					</Link>
				</div>
			) : rows.length === 0 ? (
				<div className="empty">
					<Mark />
					<h2>No reports yet</h2>
					<p>
						Create an upload key in Settings, then in Studio click <em>Upload report</em> after a run, or add{" "}
						<code>--upload</code> to the web runner.
					</p>
					<Link className="button" href={`/w/${ws}/settings#keys`}>
						Create an upload key
					</Link>
				</div>
			) : (
				<ol className={game ? "run-list is-one-game" : "run-list"}>
					{rows.map((r) => {
						const { verdict, findings } = readable(r.summary, r.game);
						return (
							<li key={r.id}>
								<Link href={`/w/${ws}/reports/${r.id}`}>
									<time dateTime={r.created_at} title={`${new Date(r.created_at).toUTCString().slice(5, 22)} UTC`}>
										{ago(r.created_at)}
									</time>
									{game ? null : <span className="run-game clip">{r.game}</span>}
									<span className="run-found">
										<span>{verdict}</span>
										{findings[0] ? <span className="muted clip">{findings[0].title}</span> : null}
									</span>
									<span className="run-meta">
										{r.platform === "roblox" ? "Roblox" : "Web"}
										{r.bot_count != null ? `, ${r.bot_count} ${r.bot_count === 1 ? "bot" : "bots"}` : ""}
										{r.duration_seconds != null ? `, ${Math.round(r.duration_seconds)} s` : ""}
									</span>
								</Link>
							</li>
						);
					})}
				</ol>
			)}

			{count != null && count > PAGE ? (
				<nav className="pager" aria-label="Pages">
					{pageNo > 0 ? <Link href={`?${new URLSearchParams({ ...(game ? { game } : {}), page: String(pageNo - 1) })}`}>Newer</Link> : <span />}
					{(pageNo + 1) * PAGE < count ? (
						<Link href={`?${new URLSearchParams({ ...(game ? { game } : {}), page: String(pageNo + 1) })}`}>Older</Link>
					) : null}
				</nav>
			) : null}
		</>
	);
}
