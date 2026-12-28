// Everything the Overview says about one game, from the lines its recent tests printed.
//
// It only rearranges what readable.ts and compare.ts read and finds nothing of its own, so each number
// and sentence traces back to a printed line. A test that didn't finish never counts as clean and is
// never compared. Text in here came from someone's game: show it as text, never follow it.

import { compare, scope, type Kind, type Mark } from "./compare.ts";
import { readable, type Player, type Readable } from "./readable.ts";

export type TestRow = { id: string; platform: string; summary: string[]; bot_count: number | null; created_at: string };

/** `short` is for lists of tests, `note` says what the status can't promise. */
export type Status = { text: string; short: string; note: string | null };
export type When = { id: string; at: string };
export type Count = { label: string; value: string; change: string | null };
export type Bar = When & { finished: boolean; first: number; look: number };
export type Recurring = { title: string; detail: string | null; marks: Mark[]; seen: number; could: number; blind: number };

export type Overview = {
	game: string;
	platform: string;
	bots: number | null;
	latest: When;
	status: Status;
	/** The newest test that finished: where the numbers come from. */
	basis: When | null;
	/** The finished test before that one: what they're compared with. */
	before: When | null;
	numbers: Count[];
	setupNote: string | null;
	history: Bar[]; // oldest first
	/** The test "fix" and "players" come from. F-numbers are that report's. */
	fixFrom: When;
	fix: { id: string; first: boolean; title: string; line: string }[];
	moreToFix: number;
	brief: string;
	recurring: Recurring[];
	players: Player[];
	/** False when that test had no way to see deaths and goals, so its zeros mean nothing. */
	tracked: boolean;
	morePlayers: number;
	recent: (When & { status: Status })[];
	/** Uploads left out because they're copies of another test here. */
	copies: number;
};

export const HISTORY = 10;
const RECURRING_TESTS = 5;
const MAX_ROWS = 5;
const MAX_PLAYERS = 8;
const LINE = 90; // characters; the report has the rest

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function statusOf(r: Readable, cutShort = r.incomplete): Status {
	const urgent = r.findings.filter((f) => f.first).length;
	const look = r.findings.length - urgent;
	const more = cutShort ? "This test was cut short, so there may be more to find." : null;
	if (r.incomplete) return { text: "The last test didn't finish", short: "Didn't finish", note: null };
	if (urgent > 0) {
		const rest = look > 0 ? `${plural(look, "more thing")} worth a look.` : null;
		return {
			text: `${plural(urgent, "thing")} to fix first`,
			short: `${urgent} to fix first${look > 0 ? `, ${look} worth a look` : ""}`,
			note: [rest, more].filter(Boolean).join(" ") || null,
		};
	}
	if (look > 0) return { text: `Nothing urgent, ${plural(look, "thing")} worth a look`, short: `Nothing urgent, ${look} worth a look`, note: more };
	if (cutShort) return { text: "The last test was cut short", short: "Cut short", note: "What it didn't find doesn't count. Run the bots again." };
	if (r.other.length > 0) {
		return { text: "This report has lines BotSpot can't read yet", short: "Some lines can't be read yet", note: "Open the report to see them." };
	}
	return {
		text: "The bots found no problems this time",
		short: "No problems found",
		note: "That doesn't mean there are none. Bots play a little differently every run, so test again after each change.",
	};
}

type Read = { row: TestRow; r: Readable; finished: boolean; scope: ReturnType<typeof scope> };

type Amount = { label: string; n: number; atLeast?: boolean };
function amounts({ r, scope }: Read): Amount[] {
	const out: Amount[] = [{ label: "To fix first", n: r.findings.filter((f) => f.first).length }];
	if (scope.tracked && scope.deaths !== null) out.push({ label: "Deaths", n: scope.deaths });
	// Old formats don't say which places were on the list, only which nobody reached.
	if (scope.tracked && (r.players.length > 0 || r.unreached.count > 0)) {
		out.push({ label: "Places nobody reached", n: r.unreached.count, atLeast: r.unreached.atLeast });
	}
	if (r.players.length > 0) out.push({ label: "Bots that quit early", n: r.players.filter((p) => p.quit).length });
	return out;
}

function numbers(now: Read, before: Read | undefined): Count[] {
	const old = new Map((before ? amounts(before) : []).map((a) => [a.label, a]));
	return amounts(now).map((a) => {
		const was = old.get(a.label);
		const change =
			!was || was.atLeast || a.atLeast ? null : a.n === was.n ? "Same as before" : `${a.n > was.n ? "Up" : "Down"} from ${was.n}`;
		return { label: a.label, value: `${a.n}${a.atLeast ? "+" : ""}`, change };
	});
}

// compare() titles these the same whatever broke, so the message has to come along.
const NEEDS_DETAIL = new Set<Kind>(["error", "file"]);

function recurring(tests: Read[]): Recurring[] {
	const [newest, ...older] = tests.map((t) => t.row);
	if (!newest || older.length === 0) return [];
	return compare(older.reverse(), [newest])
		.problems.map((p) => {
			const marks = [...p.before, ...p.after];
			const seen = marks.filter((m) => m === "seen").length;
			const blind = marks.filter((m) => m === "unknown").length;
			return { kind: p.kind, title: p.title, detail: NEEDS_DETAIL.has(p.kind) ? p.detail : null, marks, seen, blind, could: marks.length - blind };
		})
		// Gone from the last two tests isn't "keeps coming back", though it isn't proof of a fix either.
		.filter((p) => p.seen >= 2 && p.marks.slice(-2).includes("seen"))
		// When a spot of its own keeps killing bots, "Bots died" only says it again.
		.filter((p, _, all) => p.title !== "Bots died" || !all.some((o) => o.kind === "death" && o !== p))
		.sort((a, b) => b.seen - a.seen)
		.slice(0, MAX_ROWS)
		.map(({ kind: _, ...p }) => p);
}

/** As many items as fit on a line, but always the first. */
function shorten(items: string[]): string {
	let line = items[0] ?? "";
	for (const item of items.slice(1)) {
		if (line.length + item.length > LINE) return `${line}; more in the report`;
		line += `; ${item}`;
	}
	return line;
}

/** `rows` are newest first. Null when there are none. */
export function overview(game: string, rows: TestRow[]): Overview | null {
	const newest = rows[0];
	if (!newest) return null;
	const same = rows.filter((r) => r.platform === newest.platform).slice(0, HISTORY);
	// The plugin uploads its newest report however often it's asked, so one test can be here twice. Keep
	// the first upload: that's when the test was run.
	const texts = same.map((r) => r.summary.join("\n"));
	const tests = same
		.filter((_, i) => !texts.includes(texts[i]!, i + 1))
		.map((row): Read => {
			const r = readable(row.summary, game);
			const seen = scope(row.summary);
			return { row, r, scope: seen, finished: seen.complete && !r.incomplete };
		});

	const when = (t: Read): When => ({ id: t.row.id, at: t.row.created_at });
	const latest = tests[0]!;
	const [basis, before] = tests.filter((t) => t.finished);
	const usable = tests.filter((t) => !t.r.incomplete);
	const from = usable[0] ?? latest;

	const status = statusOf(latest.r, !latest.finished);
	if (latest.r.incomplete) {
		status.note = basis
			? "What's below comes from the last test that finished. Run the bots again for a fresh one."
			: "Run the bots again before trusting what's in it.";
	}

	const setups = basis?.scope.setup && before?.scope.setup ? [basis.scope.setup, before.scope.setup] : [];
	const players = from.r.incomplete ? [] : from.r.players;
	return {
		game,
		platform: newest.platform,
		bots: latest.row.bot_count,
		latest: when(latest),
		status,
		basis: basis ? when(basis) : null,
		before: before ? when(before) : null,
		numbers: basis ? numbers(basis, before) : [],
		setupNote:
			setups[0] !== setups[1]
				? `These two tests weren't set up the same way (now ${setups[0]}; before ${setups[1]}), and longer tests with more bots find more.`
				: null,
		history:
			basis && tests.length > 1
				? [...tests].reverse().map((t) => {
						const first = t.r.findings.filter((f) => f.first).length;
						return { ...when(t), finished: t.finished, first, look: t.r.findings.length - first };
					})
				: [],
		fixFrom: when(from),
		fix: from.r.findings.slice(0, MAX_ROWS).map((f) => {
			return { id: f.id, first: f.first, title: f.title, line: shorten(f.items) || f.detail };
		}),
		moreToFix: Math.max(0, from.r.findings.length - MAX_ROWS),
		brief: from.r.brief,
		recurring: recurring(usable.slice(0, RECURRING_TESTS)),
		players: players.slice(0, MAX_PLAYERS),
		tracked: from.scope.tracked,
		morePlayers: Math.max(0, players.length - MAX_PLAYERS),
		recent: tests.slice(0, MAX_ROWS).map((t) => ({ ...when(t), status: statusOf(t.r, !t.finished) })),
		copies: same.length - tests.length,
	};
}

export type ReportRef = { id: string; game: string; platform: string; created_at: string };
/** `shared`: a Roblox game and a web game both have this name. */
export type Game = ReportRef & { tests: number; shared: boolean };

/** Every game in these reports with its newest one. `refs` are newest first, and so are the games. */
export function tidyGames(refs: ReportRef[]): Game[] {
	const games = new Map<string, Game>();
	const platforms = new Map<string, Set<string>>();
	for (const ref of refs) {
		const key = `${ref.platform}|${ref.game}`;
		const known = games.get(key);
		if (known) known.tests++;
		else games.set(key, { ...ref, tests: 1, shared: false });
		platforms.set(ref.game, (platforms.get(ref.game) ?? new Set()).add(ref.platform));
	}
	return [...games.values()].map((g) => ({ ...g, shared: platforms.get(g.game)!.size > 1 }));
}

/** The game in the address, or the one tested last when there's none. Null when it's a name we don't have. */
export function pickGame(games: Game[], name: unknown, platform: unknown): Game | null {
	if (typeof name !== "string" || name === "") return games[0] ?? null;
	const named = games.filter((g) => g.game === name);
	return named.find((g) => g.platform === platform) ?? named[0] ?? null;
}

/** "2 hours ago". `now` comes in so the page uses one clock. */
export function ago(iso: string, now: number): string {
	const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
	if (!(minutes >= 1)) return "just now";
	if (minutes < 60) return `${plural(minutes, "minute")} ago`;
	if (minutes < 24 * 60) return `${plural(Math.floor(minutes / 60), "hour")} ago`;
	const days = Math.floor(minutes / (24 * 60));
	return days < 30 ? `${plural(days, "day")} ago` : `on ${new Date(iso).toUTCString().slice(5, 16)}`;
}
