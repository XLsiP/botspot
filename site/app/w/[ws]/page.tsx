import Link from "next/link";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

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
	const [{ data, count, error }, games] = await Promise.all([
		query,
		supabase.from("reports").select("game").eq("workspace_id", ws).order("game").limit(1000),
	]);
	if (error) throw new Error(`Could not load reports: ${error.message}`);
	const rows = (data ?? []) as Row[];
	const gameNames = [...new Set((games.data ?? []).map((g) => g.game as string))];

	if (!workspace.effective.cloudReports && rows.length === 0) {
		return (
			<section>
				<h1 className="page-title">Reports</h1>
				<div className="empty">
					<p>
						On the Free plan, reports stay on your computer. Upgrade to Pro to upload them here and keep the
						history of every run.
					</p>
					<Link className="button" href={`/w/${ws}/settings#plan`}>
						See plans
					</Link>
				</div>
			</section>
		);
	}

	return (
		<section>
			<div className="row-between">
				<h1 className="page-title">Reports</h1>
				{gameNames.length > 1 ? (
					<form className="filter">
						<label htmlFor="game">Game</label>
						<select id="game" name="game" defaultValue={game ?? ""}>
							<option value="">All games</option>
							{gameNames.map((g) => (
								<option key={g}>{g}</option>
							))}
						</select>
						<button type="submit" className="button small">
							Show
						</button>
					</form>
				) : null}
			</div>

			{rows.length === 0 ? (
				<div className="empty">
					<p>
						No reports yet. Create an upload key in Settings, then in Studio click <em>Upload report</em> after a
						run, or add <code>--upload</code> to the web runner.
					</p>
					<Link className="button" href={`/w/${ws}/settings#keys`}>
						Create an upload key
					</Link>
				</div>
			) : (
				<ol className="report-list">
					{rows.map((r) => (
						<li key={r.id}>
							<Link href={`/w/${ws}/reports/${r.id}`}>
								<span className="report-game">{r.game}</span>
								<span className="report-meta">
									{r.platform === "roblox" ? "Roblox" : "Web"}
									{r.bot_count != null ? `, ${r.bot_count} bots` : ""}
									{r.duration_seconds != null ? `, ${Math.round(r.duration_seconds)} s` : ""}
								</span>
								<time dateTime={r.created_at}>{new Date(r.created_at).toUTCString().slice(5, 22)} UTC</time>
								<span className="report-first">{r.summary[1] ?? r.summary[0]}</span>
							</Link>
						</li>
					))}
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
		</section>
	);
}
