// Turns a raw web report into plain-English lines. Pure: no browser, no files, no clock.
// Every line traces back to something in the report; nothing is guessed.

import type { BotRun, ErrorEntry, WebReport } from "./report.ts";

const PREFIX = "[AI Playtester]";
/** Players start leaving a page that shows nothing for about this long. */
const SLOW_LOAD_SECONDS = 5;
const LOW_AVERAGE_FPS = 30;
const LOW_WORST_FPS = 20;
const MAX_TEXT = 160;
const CONTROL_LABELS: Record<string, string> = { arrows: "arrow keys", wasd: "WASD", space: "Space", enter: "Enter", click: "click" };

/** Game text is data: one line, clipped, so it can't break or flood the summary. */
export function clip(text: string, max = MAX_TEXT): string {
	const flat = text.replace(/\s+/g, " ").trim();
	return flat.length > max ? flat.slice(0, max - 3) + "..." : flat;
}

function duration(seconds: number): string {
	const s = Math.round(seconds);
	return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

function plural(n: number, word: string): string {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function runName(bots: BotRun[], i: number): string {
	return `run ${i + 1} (${bots[i].persona})`;
}

/** "404 http://host:1/a/b.mp3" -> "404 /a/b.mp3". Leaves anything else as it is. */
function shortenUrl(message: string): string {
	return message.replace(/(https?|file):\/\/[^/\s]*(\/[^\s?#]*)?[^\s]*/g, (_m, _scheme, path: string | undefined) => path ?? "/");
}

/** Most first; ties by name so the same report always prints the same lines. */
function byCount(counts: Map<string, number>): [string, number][] {
	return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

function errorLines(errors: ErrorEntry[]): string[] {
	type Group = { kind: string; message: string; count: number; personas: string[] };
	const groups = new Map<string, Group>();
	for (const e of errors) {
		const message = clip(e.message);
		const key = `${e.kind}|${message}`;
		let g = groups.get(key);
		if (!g) {
			g = { kind: e.kind, message, count: 0, personas: [] };
			groups.set(key, g);
		}
		g.count++;
		if (e.persona && !g.personas.includes(e.persona)) g.personas.push(e.persona);
	}
	const list = [...groups.values()].sort((a, b) => b.count - a.count);
	return list.map((g) => {
		const where = g.personas.length > 0 ? ` (${g.personas.join(", ")})` : "";
		return `  - ${g.kind} x${g.count}${where}: ${g.message}`;
	});
}

export function build(report: WebReport): string[] {
	const lines: string[] = [];
	const problems: string[] = [];
	const facts: string[] = [];
	const bots = report.bots;

	const personas = bots.map((b) => b.persona).join(", ");
	lines.push(`${PREFIX} ${plural(bots.length, "run")} (${personas}) on ${report.url}, ${duration(report.duration)}`);

	if (report.aborted) {
		problems.push(`Run stopped early: ${clip(report.aborted)}. This report is incomplete.`);
	}

	// Loading
	if (report.load.blank) {
		problems.push("Never showed anything: the screen stayed blank the whole run.");
	} else if (report.load.firstScreenSeconds !== null && report.load.firstScreenSeconds > SLOW_LOAD_SECONDS) {
		problems.push(
			`Slow to load: first screen after ${report.load.firstScreenSeconds.toFixed(1)} s (players start leaving after about ${SLOW_LOAD_SECONDS} s).`,
		);
	}

	// Controls (groups: arrows, wasd, space, enter, click)
	const label = (g: string): string => CONTROL_LABELS[g] ?? g;
	const { worked, nothing } = report.controls;
	if (worked.length === 0 && nothing.length > 0) {
		problems.push(`No key or click changed the screen (tried ${nothing.map(label).join(", ")}).`);
	} else {
		if (nothing.includes("arrows") && worked.includes("wasd")) {
			problems.push("Arrow keys did nothing (WASD worked). Many players try the arrow keys first.");
		}
		if (worked.length > 0) facts.push(`Controls that worked: ${worked.map(label).join(", ")}`);
		if (nothing.length > 0) facts.push(`Did nothing: ${nothing.map(label).join(", ")}`);
	}

	// Errors and broken files
	const files = report.errors.filter((e) => e.kind === "http" || e.kind === "request_failed");
	const code = report.errors.filter((e) => e.kind === "exception" || e.kind === "console");
	if (code.length > 0) {
		const grouped = errorLines(code);
		problems.push(`Errors: ${grouped.length} unique`, ...grouped);
	}
	if (files.length > 0) {
		const grouped = errorLines(files.map((e) => ({ ...e, message: shortenUrl(e.message) })));
		problems.push(`Broken files: ${grouped.length}`, ...grouped);
	}

	// Hook: deaths and goals
	if (report.hookUsed) {
		const deaths = new Map<string, number>();
		let deathCount = 0;
		const goals = new Set<string>();
		const reachedIn = new Map<string, number>();
		for (const bot of bots) {
			const reachedThisRun = new Set<string>();
			for (const ev of bot.events) {
				if (ev.kind === "death") {
					deathCount++;
					const where = clip(ev.where ?? "somewhere", 40);
					deaths.set(where, (deaths.get(where) ?? 0) + 1);
				} else if (ev.kind === "goal" && ev.where) {
					goals.add(clip(ev.where, 40));
				} else if (ev.kind === "reached" && ev.where) {
					reachedThisRun.add(clip(ev.where, 40));
				}
			}
			for (const g of reachedThisRun) reachedIn.set(g, (reachedIn.get(g) ?? 0) + 1);
		}
		if (deathCount > 0) {
			const spots = byCount(deaths)
				.map(([where, n]) => `"${where}" x${n}`)
				.join(", ");
			problems.push(`Deaths: ${deathCount} (at ${spots})`);
		}
		const never = [...goals].filter((g) => !reachedIn.has(g)).sort();
		if (never.length > 0) {
			problems.push(`Never reached: ${never.map((g) => `"${g}"`).join(", ")}`);
		}
		for (const [goal, n] of byCount(reachedIn)) {
			const line = `Reached "${goal}" in ${n} of ${bots.length} runs`;
			if (n < bots.length) problems.push(line);
			else facts.push(line);
		}
	} else {
		facts.push(
			'Deaths and goals: not tracked. Add window.playtester?.emit("death", { where: "pit" }) to your game to see them.',
		);
	}

	// Stalls and give-ups
	for (let i = 0; i < bots.length; i++) {
		for (const ev of bots[i].events) {
			if (ev.kind === "stall") {
				problems.push(
					`Stuck (no new screen for ${Math.round(ev.idleSeconds ?? report.stallSeconds)} s): ${runName(bots, i)} at ${Math.round(ev.t)} s`,
				);
			}
		}
		if (bots[i].endReason === "gave_up") {
			problems.push(`Gave up: ${runName(bots, i)} after ${Math.round(bots[i].endedAt)} s`);
		} else if (bots[i].endReason === "crashed" || bots[i].endReason === "page_closed") {
			problems.push(`Run ended early: ${runName(bots, i)} (${bots[i].endReason.replace("_", " ")}) at ${Math.round(bots[i].endedAt)} s`);
		}
	}

	// UI layout
	for (const u of report.ui) {
		const size = u.size ? `, ${u.size[0]}x${u.size[1]} px` : "";
		problems.push(`UI: "${clip(u.name, 40)}" ${u.issue}${size} (${u.viewport[0]}x${u.viewport[1]})`);
	}

	// Frame rate
	const { average, worst } = report.fps;
	if ((average !== null && average < LOW_AVERAGE_FPS) || (worst !== null && worst < LOW_WORST_FPS)) {
		problems.push(`Frame rate drops: average ${average ?? "?"} fps, worst second ${worst ?? "?"} fps`);
	}

	lines.push(...problems);
	if (problems.length === 0) lines.push("No problems found.");
	lines.push(...facts);
	return lines;
}
