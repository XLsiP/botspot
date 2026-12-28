import Link from "next/link";
import { Mark } from "../../Logo";
import { ago, HISTORY, overview, pickGame, statusOf, tidyGames, type Game, type ReportRef, type TestRow } from "@/lib/overview.ts";
import { readable } from "@/lib/readable.ts";
import { createClient } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";
import Overview from "./Overview.tsx";
import OverviewConnect from "./OverviewConnect.tsx";
import "./overview.css";

// Summaries can be 300 KB each, so the list of games is read without them, then only the newest one of
// each game shown and the chosen game's last tests are read in full.
const NEWEST = 500;
const GAMES = 12;
const REF = "id, game, platform, created_at";
const TEST = "id, platform, summary, bot_count, created_at";

type Client = Awaited<ReturnType<typeof createClient>>;

// A failed read must never look like an empty account or a clean game, so every one of these throws.
function must<T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T {
	if (error || data === null) throw new Error(`Could not load ${what}: ${error?.message ?? "no answer"}`);
	return data;
}

async function newestReports(supabase: Client, ws: string, game?: string): Promise<ReportRef[]> {
	let query = supabase.from("reports").select(REF).eq("workspace_id", ws).order("created_at", { ascending: false });
	if (game !== undefined) query = query.eq("game", game);
	return must(await query.limit(game === undefined ? NEWEST : HISTORY), "reports");
}

async function lastTests(supabase: Client, ws: string, g: Game): Promise<TestRow[]> {
	return must(
		await supabase
			.from("reports")
			.select(TEST)
			.eq("workspace_id", ws)
			.eq("game", g.game)
			.eq("platform", g.platform)
			.order("created_at", { ascending: false })
			.limit(HISTORY),
		"tests",
	);
}

async function latestOf(supabase: Client, ws: string, games: Game[]): Promise<Map<string, string[]>> {
	if (games.length === 0) return new Map();
	const rows: { id: string; summary: string[] }[] = must(
		await supabase.from("reports").select("id, summary").eq("workspace_id", ws).in("id", games.map((g) => g.id)),
		"games",
	);
	return new Map(rows.map((r) => [r.id, r.summary]));
}

function gameHref(ws: string, g: Game): string {
	return `/w/${ws}?${new URLSearchParams({ game: g.game, ...(g.shared ? { platform: g.platform } : {}) })}`;
}

export default async function OverviewPage({
	params,
	searchParams,
}: {
	params: Promise<{ ws: string }>;
	searchParams: Promise<{ game?: string | string[]; platform?: string | string[] }>;
}) {
	const { ws } = await params;
	const query = await searchParams;
	const workspace = await requireWorkspace(ws);
	const supabase = await createClient();
	const now = Date.now();
	const games = tidyGames(await newestReports(supabase, ws));

	const bar = (
		<div className="bar">
			<h1>Overview</h1>
		</div>
	);

	if (games.length === 0) {
		if (!workspace.effective.cloudReports) {
			return (
				<>
					{bar}
					<div className="empty">
						<Mark />
						<h2>Keep your reports here</h2>
						<p>
							On the Free plan, reports stay on your computer. Upgrade to Pro to upload them here and see how your game moves from test to
							test.
						</p>
						<Link className="button" href={`/w/${ws}/settings#plan`}>
							See plans
						</Link>
					</div>
				</>
			);
		}
		const keys: { last_used_at: string | null; revoked_at: string | null }[] = must(
			await supabase.from("api_keys").select("last_used_at, revoked_at").eq("workspace_id", ws),
			"upload keys",
		);
		return (
			<>
				{bar}
				<OverviewConnect ws={ws} now={now} hasKey={keys.some((k) => !k.revoked_at)} keyUsed={keys.some((k) => k.last_used_at)} />
			</>
		);
	}

	let chosen = pickGame(games, query.game, query.platform);
	if (!chosen && typeof query.game === "string") {
		// Not among the newest reports, but it may be an older game.
		chosen = pickGame(tidyGames(await newestReports(supabase, ws, query.game)), query.game, query.platform);
	}
	const unknown = chosen ? null : String(query.game);
	const game = chosen ?? games[0]!;

	const listed = games.slice(0, GAMES);
	const others = listed.filter((g) => g.id !== game.id);
	const [rows, latest] = await Promise.all([lastTests(supabase, ws, game), latestOf(supabase, ws, others)]);
	const data = overview(game.game, rows);
	if (!data) throw new Error("Could not load tests: they were just deleted.");
	if (!listed.some((g) => g.id === game.id)) listed.push(game);
	const status = (g: Game) => {
		if (g.id === game.id) return data.status.short;
		const summary = latest.get(g.id);
		return summary ? statusOf(readable(summary, g.game)).short : "Open to see";
	};

	return (
		<>
			{bar}
			{unknown !== null ? (
				<p className="notice ov-unknown" role="status">
					There are no reports for &quot;{unknown}&quot; here. This is {game.game}, the game tested last.
				</p>
			) : null}
			{listed.length > 1 ? (
				<nav className="ov-games" aria-label="Your games">
					<ul>
						{listed.map((g) => (
							<li key={g.id}>
								<Link href={gameHref(ws, g)} prefetch={false} aria-current={g.id === game.id ? "page" : undefined}>
									<strong className="clip">{g.game}</strong>
									<span>{status(g)}</span>
									<span className="muted">
										{g.shared ? (g.platform === "roblox" ? "Roblox, " : "Web, ") : ""}
										{ago(g.created_at, now)}
									</span>
								</Link>
							</li>
						))}
					</ul>
					{games.length > GAMES ? (
						<p className="ov-note">
							The {GAMES} tested last. <Link href={`/w/${ws}/reports`}>See every game in Reports</Link>
						</p>
					) : null}
				</nav>
			) : null}
			<Overview data={data} now={now} ws={ws} shared={game.shared} />
		</>
	);
}
