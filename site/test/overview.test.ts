import { test } from "node:test";
import assert from "node:assert/strict";
import { scope } from "../lib/compare.ts";
import { ago, overview, pickGame, tidyGames, type TestRow } from "../lib/overview.ts";
import { readable } from "../lib/readable.ts";

const HEAD = "[BotSpot] 1 bot, 3 runs (one window), 194 s (limit 270 s), ended: all_bots_done";
const NOT_TESTED = "  Not tested: fighting, buying, and anything behind a button or menu. Bots only walk, jump and use prompts.";
let n = 0;
/** One Roblox test. Give them newest first, like the page does. */
function row(lines: string[], over: Partial<TestRow> = {}): TestRow {
	n++;
	return {
		id: `t${n}`,
		platform: "roblox",
		bot_count: 3,
		created_at: new Date(Date.UTC(2026, 11, 28) - n * 3600_000).toISOString(),
		summary: [HEAD, `  Run 1 (explorer): time_limit at ${n} s, 0 deaths, 9 areas explored, reached 1 target`, ...lines, NOT_TESTED],
		...over,
	};
}
const CHEST = "  Never reached by any bot: Bonus Chest @ 0,89";
const STOPPED = "  Run stopped early: window closed. This report is incomplete.";
const full = [
	HEAD,
	"  Game: Hollow Suns",
	"  Run 1 (goal_seeker): nothing_left_to_try at 56 s, 3 deaths, 50 areas explored, reached 13 targets",
	"  Run 2 (explorer): time_limit at 90 s, 0 deaths, 83 areas explored, reached 1 target",
	"  Run 3 (impatient): gave_up at 48 s, 1 death, 20 areas explored, reached 4 targets",
	"  Never reached by any bot: Bonus Chest @ 0,89; Lost Crate @ -150,0",
	"  Death spots (x, z): near (8, 72) x4",
	"  Gave up spots (x, z): near (8, 8) x1",
	"  UI: Hud.ShopButton is partly off screen on a 1096x565 screen",
	NOT_TESTED,
];
const number = (o: ReturnType<typeof overview>, label: string) => o!.numbers.find((x) => x.label === label);

test("numbers come from the printed lines, with the change since the test before in words", () => {
	const o = overview("Hollow Suns", [
		row([], { summary: full }),
		row(["  Death spots (x, z): near (8, 72) x2"], {
			summary: [HEAD, "  Run 1 (explorer): time_limit at 90 s, 2 deaths, 9 areas explored, reached 1 target", "  Death spots (x, z): near (8, 72) x2", NOT_TESTED],
		}),
	])!;
	assert.equal(o.status.text, "3 things to fix first");
	assert.deepEqual(number(o, "To fix first"), { label: "To fix first", value: "3", change: "Up from 1" });
	assert.deepEqual(number(o, "Deaths"), { label: "Deaths", value: "4", change: "Up from 2" });
	assert.deepEqual(number(o, "Places nobody reached"), { label: "Places nobody reached", value: "2", change: "Up from 0" });
	assert.deepEqual(number(o, "Bots that quit early"), { label: "Bots that quit early", value: "1", change: "Up from 0" });
	assert.equal(o.setupNote, null);
	assert.deepEqual(o.fix.map((f) => [f.id, f.title]), readable(full, "Hollow Suns").findings.map((f) => [f.id, f.title]));
	assert.deepEqual(
		o.players.map((p) => [p.name, p.how, p.seconds, p.deaths, p.reached, p.quit]),
		[
			["Goal seeker", "ran out of things to try", "56", "3 deaths", "13 things", false],
			["Explorer", "played until time ran out", "90", "0 deaths", "1 thing", false],
			["Impatient player", "gave up", "48", "1 death", "4 things", true],
		],
	);
});

test("down and same are said in words too", () => {
	const o = overview("G", [row([CHEST]), row([CHEST, "  Death spots (x, z): near (8, 72) x1"])])!;
	assert.equal(number(o, "To fix first")!.change, "Down from 2");
	assert.equal(number(o, "Places nobody reached")!.change, "Same as before");
});

test("one test: nothing to compare with, no history and nothing that keeps coming back", () => {
	const o = overview("G", [row([CHEST])])!;
	assert.ok(o.numbers.every((x) => x.change === null));
	assert.equal(o.before, null);
	assert.deepEqual(o.history, []);
	assert.deepEqual(o.recurring, []);
	assert.equal(o.recent.length, 1);
	assert.equal(overview("G", []), null);
});

test("a clean test never says the game is fine", () => {
	const o = overview("G", [row(["  No problems found."])])!;
	assert.equal(o.status.text, "The bots found no problems this time");
	assert.equal(o.recent[0]!.status.short, "No problems found");
	assert.match(o.status.note!, /doesn't mean there are none/);
	assert.deepEqual(o.fix, []);
	// Lines nobody could read are not a clean test.
	const odd = overview("G", [row([], { summary: [HEAD, "  A line from a newer plugin", "junk"] })])!;
	assert.equal(odd.status.text, "This report has lines BotSpot can't read yet");
});

test("nothing urgent", () => {
	const o = overview("G", [row(["  UI: Hud.Help is small to tap (20x20 px) on a 1096x565 screen"])])!;
	assert.equal(o.status.text, "Nothing urgent, 1 thing worth a look");
});

test("a test that didn't finish says so, and the numbers come from the last one that did", () => {
	const stopped = row([STOPPED]);
	const good = row([CHEST]);
	const older = row([CHEST, "  Death spots (x, z): near (8, 72) x1"]);
	const o = overview("G", [stopped, good, older])!;
	assert.equal(o.status.text, "The last test didn't finish");
	assert.deepEqual(o.recent.map((t) => t.status.short), ["Didn't finish", "1 to fix first", "2 to fix first"]);
	assert.equal(o.latest.id, stopped.id);
	assert.equal(o.basis!.id, good.id);
	assert.equal(o.before!.id, older.id);
	assert.equal(number(o, "To fix first")!.value, "1");
	assert.deepEqual(o.history.map((h) => [h.id, h.finished]), [[older.id, true], [good.id, true], [stopped.id, false]]);
	assert.equal(o.fix[0]!.title, 'Nobody reached "Bonus Chest"');
	// It isn't compared either: two tests had the chest, not two of three.
	assert.deepEqual(o.recurring.map((p) => [p.title, p.seen, p.could, p.blind]), [['Nobody reached "Bonus Chest"', 2, 2, 0]]);
});

test("only unfinished tests: no numbers, and it says to run again", () => {
	const o = overview("G", [row([STOPPED]), row([STOPPED])])!;
	assert.equal(o.basis, null);
	assert.deepEqual(o.numbers, []);
	assert.deepEqual(o.history, []);
	assert.deepEqual(o.players, []);
	assert.match(o.status.note!, /Run the bots again/);
	assert.equal(o.fix[0]!.title, "The test stopped early");
});

test("bots that all crashed count as findings, but not as numbers to compare", () => {
	const crash = row([], { summary: [HEAD, "  Run 1 (explorer): crashed at 4 s, 0 deaths, 1 area explored, reached 0 targets", NOT_TESTED] });
	const o = overview("G", [crash, row([CHEST])])!;
	assert.equal(o.status.text, "1 thing to fix first");
	assert.match(o.status.note!, /cut short/);
	assert.equal(o.fix[0]!.title, "1 bot quit early");
	assert.equal(o.fixFrom.id, crash.id);
	assert.notEqual(o.basis!.id, crash.id);
	assert.equal(o.history.at(-1)!.finished, false);
});

test("keeps coming back needs two sightings, a recent one, and respects tests that couldn't check", () => {
	const untried = "  Not tried, so not tested (a longer run may get to them): Bonus Chest @ 0,89";
	const o = overview("G", [row([CHEST]), row([untried]), row([CHEST]), row([]), row([CHEST])])!;
	assert.deepEqual(o.recurring.map((p) => [p.title, p.marks, p.seen, p.could, p.blind]), [
		['Nobody reached "Bonus Chest"', ["seen", "clear", "seen", "unknown", "seen"], 3, 4, 1],
	]);
	// Two tests ago and before: it may be fixed, so it doesn't "keep" coming back.
	assert.deepEqual(overview("G", [row([]), row([]), row([CHEST]), row([CHEST])])!.recurring, []);
	assert.deepEqual(overview("G", [row([CHEST]), row([]), row([])])!.recurring, []);
});

test("a deadly spot isn't listed twice, and long details are cut to a line", () => {
	const died = (...more: string[]) =>
		row([`  Death spots (x, z): ${["near (8, 72) x2", ...more].join("; ")}`, "  How bots died:", `    (4, 66), run 1 (goal_seeker) at 40 s: ${"in the air ".repeat(9)}`]);
	const o = overview("G", [died(), died("near (200, 8) x1")])!;
	assert.deepEqual(o.recurring.map((p) => p.title), ["Bots died around x 8, z 72"]);
	assert.equal(o.fix[0]!.line, "Around x 8, z 72, 2 times; more in the report");
	// Never twice in one place: then "Bots died" is all there is to say.
	const spot = (x: number) => row([`  Death spots (x, z): near (${x}, 8) x1`]);
	assert.deepEqual(overview("G", [spot(8), spot(200)])!.recurring.map((p) => p.title), ["Bots died"]);
});

test("an error that keeps coming back shows which one", () => {
	const broke = (line: number) => row(["  1 unique error:", `    Shop:${line}: attempt to index nil with 'Gems' (x3)`]);
	const [p] = overview("G", [broke(12), broke(15)])!.recurring;
	assert.equal(p!.title, "A script broke");
	assert.equal(p!.detail, "Shop:12: attempt to index nil with 'Gems'");
});

test("a Roblox game and a web game with one name are never mixed", () => {
	const o = overview("Obby", [row([CHEST]), row([], { platform: "web" }), row([CHEST])])!;
	assert.equal(o.platform, "roblox");
	assert.equal(o.recent.length, 2);
});

test("the same test uploaded twice is one test", () => {
	const first = row([CHEST]);
	const again = { ...first, id: "copy", created_at: new Date(Date.UTC(2026, 11, 29)).toISOString() };
	const o = overview("G", [again, first])!;
	assert.equal(o.copies, 1);
	assert.equal(o.latest.id, first.id);
	assert.equal(o.before, null);
});

test("deaths and places a web test couldn't see aren't shown as zero", () => {
	const o = overview("G", [
		row([], {
			platform: "web",
			summary: [HEAD, "  Run 1 (explorer): time_limit at 60 s, 0 deaths, 4 screens explored, reached 0 targets", "  No problems found.", '  Deaths and goals: not tracked. Add window.playtester?.emit("death", { where: "pit" }) to your game to see them.'],
		}),
	])!;
	assert.deepEqual(o.numbers.map((x) => x.label), ["To fix first", "Bots that quit early"]);
	assert.equal(o.tracked, false);
	assert.equal(o.status.text, "The bots found no problems this time");
});

test("old formats and junk leave out what they don't say", () => {
	const o = overview("G", [row([], { summary: ["[Playtester] 3 bots", "  Bot 1 went somewhere", "", "????", CHEST] })])!;
	assert.deepEqual(o.numbers.map((x) => x.label), ["To fix first", "Places nobody reached"]);
	assert.deepEqual(o.players, []);
	assert.doesNotThrow(() => overview("G", [row([], { summary: [""] }), row([], { summary: ["\u0000", "    x"] })]));
});

test("a list cut in upload is a minimum, so it isn't compared", () => {
	const long = `  Never reached by any bot: ${Array.from({ length: 80 }, (_, i) => `Coin number ${i} @ ${i},0`).join("; ")}`.slice(0, 1000);
	const o = overview("G", [row([long]), row([CHEST])])!;
	assert.match(number(o, "Places nobody reached")!.value, /^\d+\+$/);
	assert.equal(number(o, "Places nobody reached")!.change, null);
});

test("tests set up differently are pointed out next to the change", () => {
	const o = overview("G", [row([CHEST]), row([], { summary: ["[BotSpot] 8 bots, 600 s (limit 600 s), ended: all_bots_done", ...full.slice(1)] })])!;
	assert.match(o.setupNote!, /1 bot, 3 runs \(one window\), 270 s limit.*8 bots, 600 s limit/);
});

test("ten giant uploads stay fast and short", () => {
	const giant = () => row(Array.from({ length: 296 }, (_, i) => [`  UI: ${"x".repeat(900)}${i}-${n} is partly off screen`, `  Death spots (x, z): near (${i * 40}, ${n}) x1`, `  Bot ${i} (explorer): gave_up at 9 s, 1 death, 2 areas explored, reached 0 targets`][i % 3]!));
	const start = performance.now();
	const o = overview("G", Array.from({ length: 10 }, giant))!;
	assert.ok(performance.now() - start < 3000, `${performance.now() - start} ms`);
	assert.ok(o.players.length <= 8 && o.fix.length <= 5 && o.recurring.length <= 5);
	assert.ok(JSON.stringify({ ...o, brief: "" }).length < 60_000);
});

test("games: newest first, one entry per name and platform, capped, and ?game= falls back sensibly", () => {
	const at = (i: number) => new Date(Date.UTC(2026, 11, 28) - i * 60_000).toISOString();
	const list = tidyGames([
		{ id: "a", game: "Obby", platform: "roblox", created_at: at(0) },
		{ id: "b", game: "Tycoon", platform: "roblox", created_at: at(1) },
		{ id: "c", game: "Obby", platform: "web", created_at: at(2) },
		{ id: "d", game: "Obby", platform: "roblox", created_at: at(3) },
	]);
	assert.deepEqual(list.map((g) => [g.id, g.game, g.platform, g.tests, g.shared]), [
		["a", "Obby", "roblox", 2, true],
		["b", "Tycoon", "roblox", 1, false],
		["c", "Obby", "web", 1, true],
	]);
	assert.equal(pickGame(list, undefined, undefined)!.id, "a");
	assert.equal(pickGame(list, "Tycoon", undefined)!.id, "b");
	assert.equal(pickGame(list, "Obby", "web")!.id, "c");
	assert.equal(pickGame(list, "Obby", "nonsense")!.id, "a");
	assert.equal(pickGame(list, "Nope", undefined), null);
});

test("times are short, and never in the future", () => {
	const now = Date.UTC(2026, 11, 28, 12);
	const before = (ms: number) => ago(new Date(now - ms).toISOString(), now);
	assert.equal(before(-60_000), "just now");
	assert.equal(before(59_000), "just now");
	assert.equal(before(60_000), "1 minute ago");
	assert.equal(before(2 * 3600_000), "2 hours ago");
	assert.equal(before(26 * 3600_000), "1 day ago");
	assert.equal(before(29 * 86400_000), "29 days ago");
	assert.equal(before(40 * 86400_000), "on 18 Nov 2026");
});

test("scope says what a test could see", () => {
	assert.deepEqual(scope(full), { complete: true, setup: "1 bot, 3 runs (one window), 270 s limit", deaths: 4, tracked: true });
	assert.equal(scope([HEAD, STOPPED]).complete, false);
	assert.equal(scope([HEAD]).deaths, null);
});
