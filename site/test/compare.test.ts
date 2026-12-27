import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compare, luck, pickSides, type Group } from "../lib/compare.ts";

const HEAD = "[BotSpot] 1 bot, 3 runs (one window), 194 s (limit 270 s), ended: all_bots_done";
const NEW_PLUGIN = "  Not tested: fighting, buying, and anything behind a button or menu. Bots only walk, jump and use prompts.";
let n = 0; // no two real runs print the same lines, and copies are only counted once
const run = (...lines: string[]) => ({ id: String(n++), summary: [HEAD, `  Run 1 (explorer): time_limit at ${n} s, 0 deaths, 9 areas explored, reached 1 target`, ...lines] });
const clean = () => run("  No problems found.");
const chest = () => run("  Never reached by any bot: Chest @ 0,89");
const groups = (c: ReturnType<typeof compare>) => c.problems.map((p): [Group, string] => [p.group, p.title]);

test("luck: 3 of 3 before and 0 of 3 after happens by chance 1 time in 20", () => {
	assert.ok(Math.abs(luck(3, 3, 3) - 0.05) < 1e-9);
	assert.ok(Math.abs(luck(2, 3, 3) - 0.2) < 1e-9);
});

test("gone from three tests after being in all three before looks fixed", () => {
	const c = compare([chest(), chest(), chest()], [clean(), clean(), clean()]);
	assert.deepEqual(groups(c), [["fixed", 'Nobody reached "Chest"']]);
	assert.equal(c.verdict, "1 problem looks fixed.");
	assert.deepEqual(c.notes, []);
});

test("the Hollow Suns case, 2 of 3 before and 0 of 3 after, could still be luck", () => {
	const stuck = () =>
		run("  What blocked bots:", "    (-1, -32), against Odalys Wren at (0, -34): 2 blocked walks, 8 s, on the way to Boat (run 1 (goal_seeker))", NEW_PLUGIN);
	const free = () => run("  No problems found.", NEW_PLUGIN);
	const c = compare([stuck(), free(), stuck()], [free(), free(), free()]);
	assert.deepEqual(groups(c), [["maybe", 'Bots couldn\'t get past "Odalys Wren"']]);
	assert.match(c.problems[0]!.note, /could be luck/);
	assert.deepEqual(c.problems[0]!.before, ["seen", "clear", "seen"]);
	assert.doesNotMatch(c.verdict, /fixed\./);
});

test("one clean test is never proof", () => {
	const c = compare([chest()], [clean()]);
	assert.equal(c.problems[0]!.group, "maybe");
	assert.match(c.notes.join(), /at least 3 tests/);
});

test("still there and only after the fix", () => {
	const broke = (line: number) => run("  1 unique error:", `    Shop:${line}: attempt to index nil with 'Gems' (x3)`);
	const c = compare([broke(12)], [run("  1 unique error:", "    Shop:15: attempt to index nil with 'Gems'", "  Death spots (x, z): near (8, 72) x2")]);
	assert.deepEqual(groups(c), [["still", "A script broke"], ["new", "Bots died"]]);
	assert.match(c.problems[0]!.detail, /Shop:15/);
	assert.match(c.problems[1]!.note, /may have missed it/);
});

test("spots one square apart are the same place, far ones are not", () => {
	const died = (x: number) => run(`  Death spots (x, z): near (${x}, 72) x1`);
	assert.deepEqual(groups(compare([died(8)], [died(24)])).map(([g]) => g), ["still"]);
	// Far apart, each spot is in one test only. All that says is that bots still die.
	assert.deepEqual(groups(compare([died(8)], [died(56)])), [["still", "Bots died"]]);
});

test("a test that couldn't have seen a problem doesn't count as clean", () => {
	const cases: [string, ReturnType<typeof run>, ReturnType<typeof run>][] = [
		["stopped early", chest(), run("  Run stopped early: window closed. This report is incomplete.")],
		["never tried", chest(), run("  Not tried, so not tested (a longer run may get to them): Chest @ 0,89")],
		["now far away", chest(), run("  Far away, no walking path found (fine if locked at the start, otherwise check the way there): Chest @ 0,89")],
		["errors not all listed", run("  1 unique error:", "    Boom"), run("  6 unique errors:", "    Other", "    and 5 more")],
		["deaths not all listed", run("  Death spots (x, z): near (8, 8) x1"), run("  Death spots (x, z): near (200, 8) x1; 2 more elsewhere")],
		["list cut in upload", chest(), run(`  Never reached by any bot: ${"Aaaaaaaa @ 1,1; ".repeat(80)}`.slice(0, 1000))],
		["hard to find, but nobody got there", run("  Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.9x, 2 runs)"), run("  Never reached by any bot: Shop @ 35,-33")],
	];
	for (const [why, before, after] of cases) {
		const again = (t: ReturnType<typeof run>) => [0, 1, 2].map(() => run(...t.summary.slice(2)));
		const first = compare(again(before), again(after)).problems.find((p) => p.before[0] === "seen")!;
		assert.equal(first.group, "unclear", why);
		assert.deepEqual(first.after, ["unknown", "unknown", "unknown"], why);
	}
});

test("a report from a plugin that didn't look for blockers says nothing about them", () => {
	const blocked = run("  What blocked bots:", "    (4, 4), nothing solid seen in front: 2 blocked walks, 8 s (run 1 (explorer))", NEW_PLUGIN);
	const c = compare([clean()], [blocked]);
	assert.deepEqual(groups(c), [["unclear", "Bots couldn't get past a place around x 4, z 4"]]);
});

test("a place can't look fixed while far-away places go unnamed", () => {
	const far = () => run("  Far away, no walking path found (fine if locked): Moon @ 4000,0; and 9 more");
	const c = compare([chest(), chest(), chest()], [far(), far(), far()]);
	assert.equal(c.problems[0]!.group, "maybe");
	assert.match(c.problems[0]!.note, /far-away/);
});

test("different setups are pointed out, and unknown lines are kept", () => {
	const long = { id: "x", summary: ["[BotSpot] 3 bots, 500 s (limit 600 s), ended: all_bots_done", "  A line from a newer plugin"] };
	const c = compare([clean()], [long]);
	assert.match(c.notes.join(), /set up the same way.*1 bot, 3 runs \(one window\), 270 s limit; 3 bots, 600 s limit/);
	assert.deepEqual(c.other, ["A line from a newer plugin"]);
	assert.equal(c.verdict, "There are no problems to compare in these tests.");
});

test("every line the shared summary cases must print is understood", () => {
	const file = JSON.parse(readFileSync(new URL("../../tests/shared/summary-cases.json", import.meta.url), "utf8"));
	const lines = (file.cases as { has?: string[] }[]).flatMap((c) => c.has ?? []).filter((l) => !l.startsWith("    "));
	assert.ok(lines.length > 10, "found the cases");
	for (const line of lines) assert.deepEqual(compare([run(line)], [clean()]).other, [], line);
});

test("without picks, the chosen report is the first test after the fix, 5 a side", () => {
	const ids = Array.from({ length: 14 }, (_, i) => `t${i}`); // newest first
	const at = (m: Map<string, string>, side: string) => ids.filter((id) => m.get(id) === side);
	assert.deepEqual(at(pickSides(ids, {}, "t2"), "after"), ["t0", "t1", "t2"]);
	assert.deepEqual(at(pickSides(ids, {}, "t2"), "before"), ["t3", "t4", "t5", "t6", "t7"]);
	assert.deepEqual(at(pickSides(ids, {}, "t6"), "after"), ["t2", "t3", "t4", "t5", "t6"]);
	assert.deepEqual(at(pickSides(ids, {}, "nope"), "after"), ["t0"]);
});

test("the developer's own picks win, and tests they didn't place are left out", () => {
	const m = pickSides(["a", "b", "c"], { a: "after", c: "before", b: ["before", "after"] }, "c");
	assert.deepEqual([...m], [["a", "after"], ["b", "out"], ["c", "before"]]);
});

// Three tests on each side: enough for "Looks fixed" if the line after the fix really cleared it.
const three = (...lines: string[]) => [run(...lines), run(...lines), run(...lines)];
const after3 = (before: string[], after: string[]) =>
	compare(three(...before), three(...after)).problems.filter((p) => p.before.includes("seen")).map((p) => p.group);

test("the same thing printed another way is still the same thing", () => {
	const never = (s: string) => [`  Never reached by any bot: ${s}`];
	const blocked = (s: string) => ["  What blocked bots:", `    (-1, -32), ${s}: 2 blocked walks, 8 s (run 1 (explorer))`];
	assert.deepEqual(after3(never("Wolf (several)"), never("Wolf @ 1,2; Wolf @ 9,9")), ["still"]);
	assert.deepEqual(after3(never("Wolf @ 1,2"), ["  Not tried, so not tested (a longer run may get to them): Wolf (several)"]), ["unclear"]);
	assert.deepEqual(after3(["  UI: Hud.Shop is partly off screen on a 800x600 screen"], ["  UI: Hud.Shop is completely off screen on a 800x600 screen"]), ["still"]);
	for (const other of ["couldn't see what was in front", "nothing solid seen in front", "against Fence at (0, -33)"]) {
		assert.deepEqual(after3(blocked("against Odalys Wren at (0, -34)"), blocked(other)), ["still"], other);
	}
	for (const spots of ["near (8, 72) x2; near (24, 72) x1", "near (24, 72) x2; near (8, 72) x1"]) {
		assert.deepEqual(after3([`  Death spots (x, z): ${spots}`], ["  Death spots (x, z): near (40, 72) x3"]), ["still"], spots);
	}
});

test("web tests that couldn't see a problem don't clear it", () => {
	const pit = ['  Death spots: "pit" x2'];
	const arrows = ["  Arrow keys did nothing (WASD worked). Many players try the arrow keys first."];
	assert.deepEqual(after3(pit, ['  Deaths and goals: not tracked. Add window.playtester?.emit("death", { where: "pit" }) to your game to see them.']), ["unclear"]);
	assert.deepEqual(after3(pit, ["  Never showed anything: the screen stayed blank the whole run."]), ["unclear"]);
	assert.deepEqual(after3(arrows, ["  No key or click changed the screen (tried arrow keys, WASD)."]), ["unclear"]);
	assert.deepEqual(after3(arrows, ["  Controls that worked: WASD", "  Did nothing: arrow keys"]), ["unclear"]);
	assert.deepEqual(after3(arrows, ["  Controls that worked: arrow keys, WASD"]), ["fixed"]);
});

test("errors from Roblox's own scripts are left out, as newer plugins do", () => {
	assert.deepEqual(after3(["  1 unique error:", "    Players.<player>.PlayerScripts.PlayerModule.CameraModule:3: x"], ["  Hidden: 1 error from Roblox's own scripts (chat, camera, controls)"]), []);
});

test("a test whose bots all crashed clears nothing", () => {
	const boom = three("  1 unique error:", "    boom");
	const crashed = [1, 2, 3].map((s) => ({ id: `c${s}`, summary: [HEAD, `  Run 1 (explorer): crashed at ${s} s, 0 deaths, 1 area explored, reached 0 targets`] }));
	assert.deepEqual(groups(compare(boom, crashed)).map(([g]) => g).sort(), ["new", "unclear"]);
});

test("hard to find can't look fixed while far-away places go unnamed", () => {
	const hard = ["  Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.9x, 2 bots)"];
	assert.deepEqual(after3(hard, ["  Far away, no walking path found (fine if locked): Moon @ 4000,0; and 9 more"]), ["maybe"]);
	assert.deepEqual(after3(hard, ["  No problems found."]), ["fixed"]);
});

test("a different setup after the fix can't make anything look fixed", () => {
	const short = three("  No problems found.").map((t) => ({ ...t, summary: [HEAD.replace("270", "30"), ...t.summary.slice(1)] }));
	const boom = three("  1 unique error:", "    boom");
	assert.equal(compare(boom, short).problems[0]!.group, "maybe");
	// One short test before the fix doesn't make the short ones after it a fair comparison.
	const more = [...short, ...three("  No problems found.").map((t) => ({ ...t, summary: [HEAD.replace("270", "30"), ...t.summary.slice(1)] }))];
	assert.equal(compare([...boom, more[0]!], more.slice(1)).problems[0]!.group, "maybe");
});

test("the same report uploaded three times is one test", () => {
	const [b, a] = [chest(), clean()];
	const c = compare([b, b, b], [a, a, a]);
	assert.deepEqual(c.problems[0]!.before, ["seen"]);
	assert.equal(c.problems[0]!.group, "maybe");
	assert.match(c.notes.join(), /4 uploads are copies/);
});

test("giant uploads stay quick and never look clean", () => {
	const giant = (item: (i: number) => string, prefix: string, seed: number) => {
		let i = seed;
		return Array.from({ length: 290 }, () => {
			let line = prefix;
			while (line.length < 960) line += `${item(i++)}; `;
			return line.slice(0, -2);
		});
	};
	const start = Date.now();
	for (const [prefix, item] of [
		["  Never reached by any bot: ", (i: number) => i.toString(36)],
		["  Not tried, so not tested (x): ", (i: number) => i.toString(36)],
		["  Death spots (x, z): ", (i: number) => `near (${i * 40}, 0)`],
	] as const) {
		const tests = Array.from({ length: 20 }, (_, k) => run(...giant(item, prefix, k * 1e6)));
		const c = compare(tests.slice(0, 10), tests.slice(10));
		assert.ok(c.problems.length <= 20 * 200);
		assert.ok(c.problems.every((p) => p.group !== "fixed"));
		assert.match(c.notes.join(), /cut short/);
	}
	assert.ok(Date.now() - start < 15_000);
});

const deaths = (count: number, spots: string) => ({
	id: String(n++),
	summary: [HEAD, `  Run 1 (explorer): time_limit at ${n} s, ${count} deaths, 9 areas explored, reached 1 target`, ...(spots ? [`  Death spots (x, z): ${spots}`] : [])],
});

test("the Hollow Suns case: deaths that only moved are not new problems", () => {
	const before = [deaths(1, "near (-104, -280) x1"), deaths(3, "near (-184, -280) x1; near (104, -248) x1; near (8, -424) x1"), deaths(2, "near (-24, -152) x1; near (24, -488) x1")];
	const after = [deaths(2, "near (-104, -296) x1; near (-8, 56) x1"), deaths(2, "near (-104, -296) x1; near (-8, -488) x1"), deaths(2, "near (-104, -296) x1; near (24, -72) x1")];
	const c = compare(before, after);
	assert.deepEqual(groups(c).sort(), [["still", "Bots died"], ["still", "Bots died around x -104, z -296"]]);
	const all = c.problems.find((p) => p.title === "Bots died")!;
	assert.match(all.detail, /^Deaths in each test: 1, 3, 2 before; 2, 2, 2 after\. /);
	assert.match(all.detail, /near \(-184, -280\) x1.*After, near \(-8, 56\) x1/);
});

test("a spot that keeps coming up is still judged by itself", () => {
	const pit = () => deaths(1, "near (8, 72) x1");
	assert.deepEqual(groups(compare([pit(), pit(), pit()], [deaths(1, "near (200, 8) x1"), deaths(0, ""), deaths(0, "")])).sort(), [
		["fixed", "Bots died around x 8, z 72"],
		["still", "Bots died"],
	]);
	assert.deepEqual(groups(compare([deaths(0, ""), deaths(0, ""), deaths(0, "")], [pit(), pit(), pit()])), [["new", "Bots died around x 8, z 72"]]);
});

test("scattered deaths look fixed only when bots stop dying", () => {
	const spread = () => [8, 200, 400].map((x) => deaths(1, `near (${x}, 8) x1`));
	const none = () => [0, 0, 0].map(() => deaths(0, ""));
	assert.deepEqual(groups(compare(spread(), none())), [["fixed", "Bots died"]]);
	assert.deepEqual(groups(compare(none(), spread())), [["new", "Bots died"]]);
	const same = () => [1, 2, 3].map(() => deaths(1, "near (-300, 8) x1"));
	assert.ok(groups(compare(spread(), same())).every(([g]) => g !== "fixed"));
	const untracked = () => [1, 2, 3].map(() => run("  Deaths and goals: not tracked."));
	assert.deepEqual(groups(compare(spread(), untracked())), [["unclear", "Bots died"]]);
});

test("a long list of one-time spots is cut short", () => {
	const c = compare([deaths(9, Array.from({ length: 9 }, (_, i) => `near (${i * 100}, 0) x1`).join("; "))], [deaths(0, "")]);
	assert.match(c.problems[0]!.detail, /; and 4 more\. After, none\.$/);
});
