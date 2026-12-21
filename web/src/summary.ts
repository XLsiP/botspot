// Turns a raw report into plain-English lines. Pure: no browser, no files, no clock.
// Every line traces back to something in the report; nothing is guessed.
// The shared lines (docs/report-format.md, "Shared summary lines") are written exactly like
// plugin/src/Summary.luau writes them; tests/shared/summary-cases.json checks both.

import type { BotRun, ErrorEntry, Report, WebReport } from "./report.ts";

const PREFIX = "[AI Playtester]";
/** Players start leaving a page that shows nothing for about this long. */
const SLOW_LOAD_SECONDS = 5;
const LOW_AVERAGE_FPS = 30;
const LOW_WORST_FPS = 20;
const MAX_TEXT = 160;
const HOTSPOT_CELL = 16;
const MAX_LISTED = 5;
const CONTROL_LABELS: Record<string, string> = { arrows: "arrow keys", wasd: "WASD", space: "Space", enter: "Enter", click: "click" };
/** A run that ended like this is a problem even when no other line says so. */
const BAD_END = new Set(["gave_up", "crashed", "page_closed", "left"]);

/** Game text is data: one line, clipped, so it can't break or flood the summary. */
export function clip(text: string, max = MAX_TEXT): string {
	// ASCII whitespace only, like Luau's %s, so both summaries clip game text the same way.
	const flat = text.replace(/[ \t\n\v\f\r]+/g, " ").replace(/^ | $/g, "");
	const chars = [...flat];
	return chars.length > max ? chars.slice(0, max - 3).join("") + "..." : flat;
}

/** Whole number the way Luau's %.0f writes it: exact halves round to even. */
export function whole(n: unknown): string {
	const x = typeof n === "number" && Number.isFinite(n) ? n : 0;
	let r = Math.round(x);
	if (Math.abs(x - Math.trunc(x)) === 0.5 && r % 2 !== 0) r -= 1;
	return String(Object.is(r, -0) ? 0 : r);
}

function plural(n: number, word: string): string {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** "404 http://host:1/a/b.mp3" -> "404 /a/b.mp3". Leaves anything else as it is. */
function shortenUrls(message: string): string {
	return message.replace(/[A-Za-z]+:\/\/[^/\s]*(\/?[^\s?#]*)[^\s]*/g, (_m, path: string) => (path === "" ? "/" : path));
}

function byteOrder(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}

/** The 16-unit square a point falls in, named by its center. */
function cellKey(x: unknown, z: unknown): string {
	const cell = (v: unknown) => Math.floor((typeof v === "number" ? v : 0) / HOTSPOT_CELL) * HOTSPOT_CELL + HOTSPOT_CELL / 2;
	return `near (${cell(x)}, ${cell(z)})`;
}

/** "key xN" for the 3 most hit, most first (ties by name), then a count of the rest. */
function topSpots(counts: Map<string, number>): string[] {
	const list = [...counts].sort((a, b) => b[1] - a[1] || byteOrder(a[0], b[0]));
	const out = list.slice(0, 3).map(([k, n]) => `${k} x${n}`);
	const rest = list.slice(3).reduce((s, [, n]) => s + n, 0);
	if (rest > 0) out.push(`${rest} more elsewhere`);
	return out;
}

/** "    msg (x3)" lines, most first (ties: first seen), at most 5, then how many more. */
function errorLines(messages: string[]): { lines: string[]; unique: number } {
	const counts = new Map<string, number>();
	for (const m of messages) counts.set(m, (counts.get(m) ?? 0) + 1);
	const order = [...counts.keys()]; // insertion order = first seen; sort is stable
	order.sort((a, b) => counts.get(b)! - counts.get(a)!);
	const lines = order.slice(0, MAX_LISTED).map((m) => `    ${m}${counts.get(m)! > 1 ? ` (x${counts.get(m)})` : ""}`);
	if (order.length > MAX_LISTED) lines.push(`    and ${order.length - MAX_LISTED} more`);
	return { lines, unique: order.length };
}

function isFileError(e: ErrorEntry): boolean {
	return e.kind === "http" || e.kind === "request_failed";
}

function count(t: unknown): number {
	return t && typeof t === "object" ? Object.keys(t).length : 0;
}

function asList<T>(v: unknown): T[] {
	return Array.isArray(v) ? (v as T[]) : [];
}

/** Builds the summary for a version 5 report from any platform. */
export function build(report: Report): string[] {
	const lines: string[] = [];
	let problem = false;
	const add = (line: string) => lines.push(line);
	const addProblem = (line: string) => {
		problem = true;
		lines.push(line);
	};

	const bots = asList<BotRun>(report.bots);
	const solo = report.mode === "solo";
	const unit = solo ? "run" : "bot";
	const exploredUnit = report.exploredUnit === "screen" ? "screen" : "area";

	const who = solo ? `1 bot, ${plural(bots.length, "run")} (one window)` : plural(bots.length, "bot");
	add(`${PREFIX} ${who}, ${whole(report.duration)} s (limit ${whole(report.timeLimit)} s), ended: ${report.endReason ?? "unknown"}`);
	if (typeof report.game === "string" && report.game !== "") add(`  Game: ${clip(report.game, 100)}`);
	// A report that stopped early never reads as clean.
	const aborted = typeof report.aborted === "string" ? report.aborted : report.endReason === "aborted" ? "no reason given" : null;
	if (aborted !== null) addProblem(`  Run stopped early: ${clip(aborted)}. This report is incomplete.`);
	if (bots.length === 0) addProblem("  No bot played, so there is nothing to report on.");

	// One line per bot.
	for (const bot of bots) {
		if (BAD_END.has(bot.endReason)) problem = true;
		add(
			`  ${solo ? "Run" : "Bot"} ${bot.id ?? 0} (${bot.persona}): ${bot.endReason ?? "time_limit"} at ${whole(bot.endedAt)} s, ` +
				`${plural(bot.deaths ?? 0, "death")}, ${plural(bot.explored ?? 0, exploredUnit)} explored, reached ${plural(count(bot.reached), "target")}`,
		);
	}

	// How many bots reached each target.
	const never: string[] = [];
	const some: string[] = [];
	for (const name of Object.keys(report.targets ?? {}).sort(byteOrder)) {
		const reachedBy = bots.filter((b) => b.reached && typeof b.reached === "object" && Object.hasOwn(b.reached, name)).length;
		if (reachedBy === 0) never.push(clip(name, 80));
		else if (reachedBy < bots.length) some.push(`${clip(name, 80)} (${reachedBy}/${bots.length})`);
	}
	if (never.length > 0) addProblem(`  Never reached by any bot: ${never.join("; ")}`);
	if (some.length > 0) addProblem(`  ${solo ? "Reached in only some runs" : "Reached by only some bots"}: ${some.join("; ")}`);

	// Where bots died and stalled: by square when the event has a position, else by label or run.
	const spots = (kind: string) => {
		const cells = new Map<string, number>();
		const labels = new Map<string, number>();
		const runs: string[] = [];
		for (const bot of bots) {
			for (const ev of asList<BotRun["events"][number]>(bot.events)) {
				if (ev.kind !== kind) continue;
				if (Array.isArray(ev.pos)) {
					const key = cellKey(ev.pos[0], ev.pos[2]);
					cells.set(key, (cells.get(key) ?? 0) + 1);
				} else {
					const key = typeof ev.where === "string" ? `"${clip(ev.where, 40)}"` : "spot unknown";
					labels.set(key, (labels.get(key) ?? 0) + 1);
					runs.push(`${unit} ${bot.id ?? 0} (${bot.persona}) at ${whole(ev.t)} s`);
				}
			}
		}
		return { cells, labels, runs };
	};
	const deaths = spots("death");
	if (deaths.cells.size > 0) addProblem(`  Death spots (x, z): ${topSpots(deaths.cells).join("; ")}`);
	if (deaths.labels.size > 0) addProblem(`  Death spots: ${topSpots(deaths.labels).join("; ")}`);
	const stalls = spots("stall");
	if (stalls.cells.size > 0) addProblem(`  Stall spots (x, z): ${topSpots(stalls.cells).join("; ")}`);
	if (stalls.runs.length > 0) {
		const shown = stalls.runs.slice(0, MAX_LISTED);
		if (stalls.runs.length > MAX_LISTED) shown.push(`${stalls.runs.length - MAX_LISTED} more`);
		addProblem(`  Stalls: ${shown.join("; ")}`);
	}

	// Errors, de-duplicated: code errors, then broken files.
	const errors = asList<ErrorEntry>(report.errors);
	const code = errors.filter((e) => !isFileError(e)).map((e) => clip(String(e.message).replace(/Players\.\w+/g, "Players.<player>")));
	const files = errors.filter(isFileError).map((e) => clip(shortenUrls(String(e.message))));
	if (code.length > 0) {
		const g = errorLines(code);
		addProblem(`  ${plural(g.unique, "unique error")}:`);
		lines.push(...g.lines);
	}
	if (files.length > 0) {
		const g = errorLines(files);
		addProblem(`  Broken files: ${g.unique}`);
		lines.push(...g.lines);
	}

	// UI problems the bots saw on screen.
	for (const u of asList<Report["ui"][number]>(report.ui)) {
		const size = Array.isArray(u.size) ? ` (${whole(u.size[0])}x${whole(u.size[1])} px)` : "";
		const screen = Array.isArray(u.viewport) ? ` on a ${whole(u.viewport[0])}x${whole(u.viewport[1])} screen` : "";
		addProblem(`  UI: ${clip(String(u.name), 40)} is ${u.issue}${size}${screen}`);
	}

	const facts = report.platform === "web" ? webLines(report as WebReport, addProblem) : [];

	if (!problem) add("  No problems found.");
	lines.push(...facts);
	return lines;
}

/** Web-only lines: loading, controls, frame rate. Problems go through addProblem; facts are returned. */
function webLines(report: WebReport, addProblem: (line: string) => void): string[] {
	const facts: string[] = [];
	if (report.load?.blank) {
		addProblem("  Never showed anything: the screen stayed blank the whole run.");
	} else if (typeof report.load?.firstScreenSeconds === "number" && report.load.firstScreenSeconds > SLOW_LOAD_SECONDS) {
		addProblem(
			`  Slow to load: first screen after ${report.load.firstScreenSeconds.toFixed(1)} s (players start leaving after about ${SLOW_LOAD_SECONDS} s).`,
		);
	}

	if (report.controls) {
		const label = (g: string): string => CONTROL_LABELS[g] ?? g;
		const { worked, nothing } = report.controls;
		if (worked.length === 0 && nothing.length > 0) {
			addProblem(`  No key or click changed the screen (tried ${nothing.map(label).join(", ")}).`);
		} else {
			if (nothing.includes("arrows") && worked.includes("wasd")) {
				addProblem("  Arrow keys did nothing (WASD worked). Many players try the arrow keys first.");
			}
			if (worked.length > 0) facts.push(`  Controls that worked: ${worked.map(label).join(", ")}`);
			if (nothing.length > 0) facts.push(`  Did nothing: ${nothing.map(label).join(", ")}`);
		}
	}

	const average = report.fps?.average ?? null;
	const worst = report.fps?.worst ?? null;
	if ((average !== null && average < LOW_AVERAGE_FPS) || (worst !== null && worst < LOW_WORST_FPS)) {
		addProblem(`  Frame rate drops: average ${average ?? "?"} fps, worst second ${worst ?? "?"} fps`);
	}

	if (report.hookUsed === false) {
		facts.push('  Deaths and goals: not tracked. Add window.playtester?.emit("death", { where: "pit" }) to your game to see them.');
	}
	return facts;
}
