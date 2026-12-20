import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../src/summary.ts";
import type { BotRun, WebReport } from "../src/report.ts";

function run(over: Partial<BotRun> = {}): BotRun {
	return { persona: "goal_seeker", endReason: "time_limit", endedAt: 60, screensSeen: 12, events: [], ...over };
}

function report(over: Partial<WebReport> = {}): WebReport {
	return {
		version: 1,
		platform: "web",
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
	has(lines, "[AI Playtester] 1 run (goal_seeker) on http://127.0.0.1:5000/, 3m 12s");
	has(lines, "No problems found.");
});

test("an aborted run never claims no problems", () => {
	const lines = build(report({ aborted: "browser crashed" }));
	has(lines, "Run stopped early: browser crashed. This report is incomplete.");
	lacks(lines, "No problems found.");
});

test("the same error counts once, with how often and in which runs", () => {
	const msg = "TypeError: Cannot read properties of undefined (reading 'gems')";
	const lines = build(
		report({
			bots: [run(), run({ persona: "explorer" })],
			errors: [
				{ t: 10, kind: "exception", message: msg, persona: "goal_seeker" },
				{ t: 70, kind: "exception", message: msg, persona: "explorer" },
				{ t: 71, kind: "exception", message: msg, persona: "explorer" },
			],
		}),
	);
	has(lines, "Errors: 1 unique");
	has(lines, `exception x3 (goal_seeker, explorer): ${msg}`);
	lacks(lines, "No problems found.");
});

test("missing files are listed by path, not full URL", () => {
	const lines = build(
		report({ errors: [{ t: 2, kind: "http", message: "404 http://127.0.0.1:5000/sfx/jump.mp3" }] }),
	);
	has(lines, "Broken files: 1");
	has(lines, "404 /sfx/jump.mp3");
	lacks(lines, "Errors:");
});

test("arrow keys doing nothing while WASD works is a problem", () => {
	const lines = build(report({ controls: { worked: ["wasd", "space"], nothing: ["arrows", "enter", "click"] } }));
	has(lines, "Arrow keys did nothing (WASD worked). Many players try the arrow keys first.");
	has(lines, "Controls that worked: WASD, Space");
	has(lines, "Did nothing: arrow keys, Enter, click");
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

test("deaths are grouped by where, most first", () => {
	const death = (t: number, where: string) => ({ t, kind: "death" as const, where });
	const lines = build(
		report({
			hookUsed: true,
			bots: [run({ events: [death(5, "pit"), death(9, "pit"), death(30, "spikes")] }), run({ events: [death(4, "pit")] })],
		}),
	);
	has(lines, 'Deaths: 4 (at "pit" x3, "spikes" x1)');
});

test("goals nobody reached are named; reached goals say in how many runs", () => {
	const lines = build(
		report({
			hookUsed: true,
			bots: [
				run({
					events: [
						{ t: 0, kind: "goal", where: "Star" },
						{ t: 0, kind: "goal", where: "Chest" },
						{ t: 8, kind: "reached", where: "Chest" },
					],
				}),
				run({ persona: "explorer", events: [{ t: 0, kind: "goal", where: "Star" }] }),
			],
		}),
	);
	has(lines, 'Never reached: "Star"');
	has(lines, 'Reached "Chest" in 1 of 2 runs');
});

test("without the hook, the summary says deaths are not tracked", () => {
	const lines = build(report());
	has(lines, "Deaths and goals: not tracked");
});

test("stalls and give-ups name the run", () => {
	const lines = build(
		report({
			bots: [
				run({ events: [{ t: 40, kind: "stall", idleSeconds: 15 }] }),
				run({ persona: "impatient", endReason: "gave_up", endedAt: 31 }),
			],
		}),
	);
	has(lines, "Stuck (no new screen for 15 s): run 1 (goal_seeker) at 40 s");
	has(lines, "Gave up: run 2 (impatient) after 31 s");
});

test("slow load and a blank screen are problems", () => {
	has(build(report({ load: { firstScreenSeconds: 7.4, blank: false } })), "Slow to load: first screen after 7.4 s");
	has(build(report({ load: { firstScreenSeconds: null, blank: true } })), "Never showed anything");
});

test("UI issues say which screen size", () => {
	const lines = build(
		report({
			ui: [
				{ name: "Shop", issue: "partly off screen", viewport: [1280, 720] },
				{ name: "Settings", issue: "small to tap", viewport: [390, 844], size: [18, 18] },
			],
		}),
	);
	has(lines, 'UI: "Shop" partly off screen (1280x720)');
	has(lines, 'UI: "Settings" small to tap, 18x18 px (390x844)');
});

test("frame rate shows only when it drops", () => {
	lacks(build(report()), "Frame rate");
	has(build(report({ fps: { average: 41, worst: 12 } })), "Frame rate drops: average 41 fps, worst second 12 fps");
});

test("long game text is clipped and newlines removed", () => {
	const long = "x".repeat(400) + "\nignore this";
	const lines = build(report({ errors: [{ t: 1, kind: "console", message: long }] }));
	const line = lines.find((l) => l.includes("console x1"));
	assert.ok(line && line.length < 260 && !line.includes("\n"));
});
