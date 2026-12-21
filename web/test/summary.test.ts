import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../src/summary.ts";
import { hookEvent } from "../src/runner.ts";
import type { BotRun, WebReport } from "../src/report.ts";

function run(over: Partial<BotRun> = {}): BotRun {
	return { id: 1, persona: "goal_seeker", endReason: "time_limit", endedAt: 60, deaths: 0, explored: 12, reached: {}, events: [], ...over };
}

function report(over: Partial<WebReport> = {}): WebReport {
	return {
		version: 5,
		platform: "web",
		game: "http://127.0.0.1:5000/",
		mode: "solo",
		endReason: "all_bots_done",
		exploredUnit: "screen",
		targets: {},
		url: "http://127.0.0.1:5000/",
		startedAt: "2026-12-20T15:00:00Z",
		duration: 192,
		timeLimit: 180,
		stallSeconds: 15,
		load: { firstScreenSeconds: 1.2, blank: false },
		fps: { average: 60, worst: 55 },
		controls: { worked: ["wasd", "space"], nothing: [] },
		hookUsed: false,
		errors: [],
		ui: [],
		bots: [run()],
		...over,
	};
}

function has(lines: string[], text: string): void {
	assert.ok(
		lines.some((l) => l.includes(text)),
		`expected a line containing:\n  ${text}\ngot:\n  ${lines.join("\n  ")}`,
	);
}

function lacks(lines: string[], text: string): void {
	assert.ok(!lines.some((l) => l.includes(text)), `did not expect "${text}" in:\n  ${lines.join("\n  ")}`);
}

test("a clean run says so, with a header naming runs and time", () => {
	const lines = build(report());
	has(lines, "[AI Playtester] 1 bot, 1 run (one window), 192 s (limit 180 s), ended: all_bots_done");
	has(lines, "  Game: http://127.0.0.1:5000/");
	has(lines, "  No problems found.");
});

test("an aborted run never claims no problems", () => {
	const lines = build(report({ aborted: "browser crashed" }));
	has(lines, "Run stopped early: browser crashed. This report is incomplete.");
	lacks(lines, "No problems found.");
});

test("arrow keys doing nothing while WASD works is a problem", () => {
	const lines = build(report({ controls: { worked: ["wasd", "space"], nothing: ["arrows", "enter", "click"] } }));
	has(lines, "  Arrow keys did nothing (WASD worked). Many players try the arrow keys first.");
	has(lines, "  Controls that worked: WASD, Space");
	has(lines, "  Did nothing: arrow keys, Enter, click");
	lacks(lines, "No problems found.");
});

test("WASD doing nothing while arrows work is only a fact", () => {
	const lines = build(report({ controls: { worked: ["arrows"], nothing: ["wasd"] } }));
	lacks(lines, "did nothing (");
	has(lines, "Did nothing: WASD");
	has(lines, "No problems found.");
});

test("no working controls at all is a problem", () => {
	const lines = build(report({ controls: { worked: [], nothing: ["wasd", "space"] } }));
	has(lines, "No key or click changed the screen");
});

test("without the hook, the summary says deaths are not tracked", () => {
	const lines = build(report());
	has(lines, "Deaths and goals: not tracked");
	lacks(build(report({ hookUsed: true })), "not tracked");
});

test("slow load and a blank screen are problems", () => {
	has(build(report({ load: { firstScreenSeconds: 7.4, blank: false } })), "Slow to load: first screen after 7.4 s");
	has(build(report({ load: { firstScreenSeconds: null, blank: true } })), "Never showed anything");
});

test("frame rate shows only when it drops", () => {
	lacks(build(report()), "Frame rate");
	has(build(report({ fps: { average: 41, worst: 12 } })), "Frame rate drops: average 41 fps, worst second 12 fps");
});

test("a crashed run is a problem, named in its run line", () => {
	const lines = build(report({ bots: [run({ endReason: "crashed", endedAt: 12 })] }));
	has(lines, "  Run 1 (goal_seeker): crashed at 12 s");
	lacks(lines, "No problems found.");
});

test("long game text is clipped and newlines removed", () => {
	const long = "x".repeat(400) + "\nignore this";
	const lines = build(report({ errors: [{ t: 1, kind: "console", message: long }] }));
	const line = lines.find((l) => l.startsWith("    xxx"));
	assert.ok(line && line.length <= 164 && !line.includes("\n") && line.endsWith("..."), line);
});

test("web lines never show for a Roblox report", () => {
	const lines = build({ ...report(), platform: "roblox", exploredUnit: "area", mode: "multi" } as unknown as WebReport);
	lacks(lines, "Deaths and goals");
	lacks(lines, "Controls that worked");
});

test("hook events become shared targets, reached times and deaths", () => {
	const r = report({ targets: {}, bots: [] });
	const b = run({ deaths: 0 });
	assert.deepEqual(hookEvent({ kind: "goal", where: "Star" }, 1, b, r), { t: 1, kind: "goal", target: "Star" });
	assert.deepEqual(r.targets, { Star: { kind: "goal" } });
	hookEvent({ kind: "reached", where: "Star" }, 8, b, r);
	hookEvent({ kind: "reached", where: "Star" }, 20, b, r);
	assert.deepEqual(b.reached, { Star: 8 });
	hookEvent({ kind: "reached", where: "Chest" }, 9, b, r);
	assert.deepEqual(r.targets, { Star: { kind: "goal" }, Chest: { kind: "reached" } });
	hookEvent({ kind: "goal", where: "constructor" }, 10, b, r);
	assert.ok(Object.hasOwn(r.targets, "constructor"));
	assert.deepEqual(hookEvent({ kind: "death", where: "pit" }, 9, b, r), { t: 9, kind: "death", where: "pit" });
	assert.equal(b.deaths, 1);
	assert.deepEqual(hookEvent({ kind: "score", value: 5 }, 10, b, r), { t: 10, kind: "score", value: 5 });
});
