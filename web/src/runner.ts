// One run: open the game in a hidden browser, play each persona in turn, collect a WebReport.
// Bots use real mouse and keyboard input through Playwright, like a player at the keyboard.
// Anything that goes wrong ends up in the report (aborted / crashed), never as a clean run.

import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { AVOID_TEXT, CONTROL_GROUPS, START_TEXT, controlsFrom, giveUpSeconds, nextAction, seeded, type Controls } from "./bot.ts";
import { REPORT_VERSION, type BotEvent, type BotRun, type ErrorEntry, type Persona, type UiIssue, type WebReport } from "./report.ts";
import { clip } from "./summary.ts";
import { Eye, changedPixels, fingerprint, idleMask, isBlank, isNew, type Thumb } from "./vision.ts";

export type RunOptions = {
	url: string;
	personas: Persona[];
	secondsPerPersona: number;
	stallSeconds: number;
	headed: boolean;
	seed: number;
	log: (line: string) => void;
};

const DESKTOP = { width: 1280, height: 720 };
const PHONE = { width: 390, height: 844 };
const LOAD_TIMEOUT_S = 20;
const HOOK_KINDS = ["death", "checkpoint", "score", "goal", "reached"];
const PROGRESS_KINDS = new Set(["checkpoint", "score", "reached"]);

// Runs inside the game page before its own scripts. Only adds window.playtester (the optional hook)
// and a frame counter. It never touches the game's own objects.
function pageInit(kinds: string[]): void {
	const w = window as unknown as Record<string, unknown>;
	const events: { kind: string; where?: string; value?: number }[] = [];
	const allowed = new Set(kinds);
	w.__playtesterEvents = events;
	Object.defineProperty(window, "playtester", {
		configurable: false,
		writable: false,
		value: Object.freeze({
			emit(kind: unknown, data?: { where?: unknown; value?: unknown }) {
				if (typeof kind !== "string" || !allowed.has(kind) || events.length >= 5000) return;
				const where = data && data.where != null ? String(data.where).slice(0, 80) : undefined;
				const value = data && typeof data.value === "number" && Number.isFinite(data.value) ? data.value : undefined;
				events.push({ kind, where, value });
			},
		}),
	});
	const fps: number[] = [];
	w.__playtesterFps = fps;
	let frames = 0;
	let since = performance.now();
	const tick = (now: number) => {
		frames++;
		if (now - since >= 1000) {
			fps.push(Math.round((frames * 1000) / (now - since)));
			frames = 0;
			since = now;
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}

/** Visible buttons in the page, with layout problems for this viewport. Runs in the page. */
function scanButtons(): { buttons: { name: string; x: number; y: number }[]; ui: Omit<UiIssue, "viewport">[] } {
	const vw = document.documentElement.clientWidth || innerWidth;
	const vh = innerHeight;
	const buttons: { name: string; x: number; y: number }[] = [];
	const ui: Omit<UiIssue, "viewport">[] = [];
	const nodes = document.querySelectorAll<HTMLElement>(
		'button, [role="button"], input[type="button"], input[type="submit"], a[href]',
	);
	for (const el of nodes) {
		const style = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		if (style.visibility === "hidden" || style.display === "none" || r.width === 0 || r.height === 0) continue;
		// What a player can actually see: covers display, visibility, opacity and content-visibility.
		if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
		const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.id || el.tagName)
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 40);
		const onScreen = r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
		if (!onScreen) continue;
		if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
			ui.push({ name, issue: "partly off screen" });
		}
		if (r.width < 24 || r.height < 24) {
			ui.push({ name, issue: "small to tap", size: [Math.round(r.width), Math.round(r.height)] });
		}
		if (el.tagName !== "A") buttons.push({ name, x: r.left + r.width / 2, y: r.top + r.height / 2 });
	}
	for (const c of document.querySelectorAll("canvas")) {
		const r = c.getBoundingClientRect();
		if (r.width > vw + 1) ui.push({ name: c.id ? `canvas#${c.id}` : "canvas", issue: "canvas wider than screen" });
	}
	return { buttons, ui };
}

/** The game's main canvas, or the viewport if there is none. */
async function playArea(page: Page): Promise<{ x: number; y: number; w: number; h: number }> {
	const box = await page.evaluate(() => {
		let best: DOMRect | null = null;
		for (const c of document.querySelectorAll("canvas")) {
			const r = c.getBoundingClientRect();
			if (!best || r.width * r.height > best.width * best.height) best = r;
		}
		return best ? { x: best.left, y: best.top, w: best.width, h: best.height } : null;
	});
	const vp = page.viewportSize() ?? DESKTOP;
	return box && box.w > 0 && box.h > 0 ? box : { x: 0, y: 0, w: vp.width, h: vp.height };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function run(opts: RunOptions): Promise<WebReport> {
	const started = Date.now();
	const report: WebReport = {
		version: REPORT_VERSION,
		platform: "web",
		game: opts.url,
		mode: "solo",
		url: opts.url,
		startedAt: new Date(started).toISOString(),
		duration: 0,
		timeLimit: opts.secondsPerPersona * opts.personas.length,
		stallSeconds: opts.stallSeconds,
		endReason: "all_bots_done",
		exploredUnit: "screen",
		// Unknown until a run gets through loading; a crash before then must not read as "blank screen".
		load: { firstScreenSeconds: null, blank: false },
		fps: { average: null, worst: null },
		controls: { worked: [], nothing: [] },
		hookUsed: false,
		targets: {},
		errors: [],
		ui: [],
		bots: [],
	};
	const fpsSamples: number[] = [];
	const uiSeen = new Set<string>();
	const addUi = (issues: Omit<UiIssue, "viewport">[], vp: { width: number; height: number }) => {
		for (const u of issues) {
			const key = `${u.name}|${u.issue}|${vp.width}x${vp.height}`;
			if (uiSeen.has(key)) continue;
			uiSeen.add(key);
			report.ui.push({ ...u, viewport: [vp.width, vp.height] });
		}
	};

	let browser: Browser | null = null;
	let eye: Eye | null = null;
	try {
		browser = await chromium.launch({ headless: !opts.headed });
		eye = await Eye.open(browser);

		// Phone layout check: load once at phone size, read the layout, close.
		{
			const ctx = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true });
			const page = await ctx.newPage();
			watchErrors(page, report.errors, () => started, undefined);
			await page.addInitScript(pageInit, HOOK_KINDS);
			await page.goto(opts.url, { waitUntil: "load", timeout: LOAD_TIMEOUT_S * 1000 }).catch((e: Error) => {
				report.errors.push({ t: secs(started), kind: "request_failed", message: `page did not load on phone: ${clip(e.message)}` });
			});
			await sleep(2500);
			addUi((await page.evaluate(scanButtons)).ui, PHONE);
			await ctx.close();
		}

		let controls: Controls | null = null;
		for (let i = 0; i < opts.personas.length; i++) {
			const persona = opts.personas[i];
			opts.log(`[AI Playtester] Run ${i + 1} of ${opts.personas.length}: ${persona}`);
			const result = await playOne(browser, eye, opts, persona, i, started, report, addUi, fpsSamples, controls);
			controls = result.controls;
			report.bots.push(result.run);
		}
	} catch (e) {
		report.aborted = e instanceof Error ? e.message : String(e);
		report.endReason = "aborted";
	} finally {
		await eye?.close().catch(() => {});
		await browser?.close().catch(() => {});
	}

	if (fpsSamples.length > 0) {
		report.fps.average = Math.round(fpsSamples.reduce((s, v) => s + v, 0) / fpsSamples.length);
		report.fps.worst = Math.min(...fpsSamples);
	}
	report.duration = secs(started);
	return report;
}

function secs(since: number): number {
	return Math.round((Date.now() - since) / 100) / 10;
}

function watchErrors(page: Page, errors: ErrorEntry[], origin: () => number, bot: number | undefined): void {
	const push = (kind: ErrorEntry["kind"], message: string) => {
		if (errors.length < 2000) errors.push({ t: secs(origin()), kind, message: clip(message, 300), ...(bot ? { bot } : {}) });
	};
	page.on("pageerror", (e) => push("exception", e.message.startsWith(e.name) ? e.message : `${e.name}: ${e.message}`));
	page.on("console", (m) => {
		if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) push("console", m.text());
	});
	page.on("requestfailed", (r) => {
		const why = r.failure()?.errorText ?? "failed";
		if (why !== "net::ERR_ABORTED") push("request_failed", `${why} ${r.url()}`);
	});
	page.on("response", (r) => {
		if (r.status() >= 400) push("http", `${r.status()} ${r.url()}`);
	});
}

async function playOne(
	browser: Browser,
	eye: Eye,
	opts: RunOptions,
	persona: Persona,
	index: number,
	started: number,
	report: WebReport,
	addUi: (u: Omit<UiIssue, "viewport">[], vp: { width: number; height: number }) => void,
	fpsSamples: number[],
	known: Controls | null,
): Promise<{ run: BotRun; controls: Controls | null }> {
	const runStart = Date.now();
	const t = () => secs(runStart);
	const events: BotEvent[] = [];
	const run: BotRun = { id: index + 1, persona, endReason: "time_limit", endedAt: 0, deaths: 0, explored: 0, reached: {}, events };
	const random = seeded(opts.seed + index * 7919);
	const context: BrowserContext = await browser.newContext({ viewport: DESKTOP });
	let closed: BotRun["endReason"] | null = null;
	let finishing = false;
	let controls = known;
	try {
		const page = await context.newPage();
		page.on("crash", () => (closed = "crashed"));
		page.on("close", () => {
			if (!finishing) closed ??= "page_closed";
		});
		watchErrors(page, report.errors, () => started, run.id);
		await page.addInitScript(pageInit, HOOK_KINDS);
		const origin = new URL(opts.url).origin;

		// Load, and time the first non-blank screen.
		const loadStart = Date.now();
		await page.goto(opts.url, { waitUntil: "commit", timeout: LOAD_TIMEOUT_S * 1000 });
		let firstScreen: number | null = null;
		let last: Thumb = [];
		while ((Date.now() - loadStart) / 1000 < LOAD_TIMEOUT_S && !closed) {
			last = await eye.look(page);
			if (!isBlank(last)) {
				firstScreen = Math.round((Date.now() - loadStart) / 100) / 10;
				break;
			}
			await sleep(200);
		}
		if (index === 0 && !closed) report.load = { firstScreenSeconds: firstScreen, blank: firstScreen === null };
		events.push({ t: t(), kind: "note", message: firstScreen === null ? "screen stayed blank" : `first screen at ${firstScreen} s` });

		let mask: boolean[] = [];
		const hookSeen = new Set<string>();
		const seen: string[] = [fingerprint(last)];
		const clicked = new Set<string>();
		let lastProgress = Date.now();
		let stalled = false;

		const drainHook = async () => {
			const got = await page
				.evaluate(() => {
					const w = window as unknown as { __playtesterEvents?: { kind: string; where?: string; value?: number }[] };
					return w.__playtesterEvents ? w.__playtesterEvents.splice(0) : [];
				})
				.catch(() => []);
			for (const ev of got) {
				report.hookUsed = true;
				events.push(hookEvent(ev, t(), run, report));
				// Progress is something new: a first visit to a goal or checkpoint, or a score that moved.
				// Reaching the same chest again after every respawn is not progress.
				if (!PROGRESS_KINDS.has(ev.kind)) continue;
				const key = ev.kind === "score" ? `score=${ev.value}` : `${ev.kind}:${ev.where}`;
				if (!hookSeen.has(key)) {
					hookSeen.add(key);
					lastProgress = Date.now();
				}
			}
		};
		const lookAndScore = async () => {
			const now = await eye.look(page);
			const fp = fingerprint(now, mask);
			if (isNew(fp, seen)) {
				seen.push(fp);
				lastProgress = Date.now();
			}
			return now;
		};
		const pressButton = async (want: (name: string) => boolean): Promise<boolean> => {
			const scan = await page.evaluate(scanButtons);
			addUi(scan.ui, DESKTOP);
			const target = scan.buttons.find((b) => want(b.name) && !AVOID_TEXT.test(b.name));
			if (!target) return false;
			await page.mouse.click(target.x, target.y);
			clicked.add(target.name);
			events.push({ t: t(), kind: "clicked", where: target.name });
			return true;
		};
		const backIfLeft = async () => {
			if (new URL(page.url()).origin !== origin) {
				events.push({ t: t(), kind: "note", message: "a click left the game; went back" });
				await page.goBack({ timeout: 5000 }).catch(() => page.goto(opts.url));
			}
		};

		// Get into the game: press a Play/Start button, like a player would.
		await sleep(300);
		for (let tries = 0; tries < 3; tries++) {
			if (await pressButton((n) => START_TEXT.test(n))) {
				await sleep(800);
				break;
			}
			await sleep(700);
		}
		await backIfLeft();
		await drainHook();

		// Watch the screen with hands off for a moment: what moves on its own is background, not progress.
		const idleFrames: Thumb[] = [await eye.look(page)];
		for (let k = 0; k < 3; k++) {
			await sleep(250);
			idleFrames.push(await eye.look(page));
		}
		mask = idleMask(idleFrames);
		let noise = 0;
		for (let k = 1; k < idleFrames.length; k++) noise = Math.max(noise, changedPixels(idleFrames[k - 1], idleFrames[k]));
		seen.length = 0;
		seen.push(fingerprint(idleFrames[idleFrames.length - 1], mask));
		lastProgress = Date.now();

		// Learn the controls once (first run), by watching what changes the screen.
		if (!controls) {
			const learned = await learnControls(page, eye, report, noise);
			controls = learned.controls;
			events.push({ t: t(), kind: "note", message: `controls tried (changed pixels, need > ${learned.threshold}): ${learned.notes}` });
		}

		const deadline = runStart + opts.secondsPerPersona * 1000;
		const giveUp = giveUpSeconds(persona, opts.stallSeconds);
		while (Date.now() < deadline && !closed) {
			const idle = (Date.now() - lastProgress) / 1000;
			if (idle >= giveUp) {
				run.endReason = "gave_up";
				break;
			}
			if (idle >= opts.stallSeconds && !stalled) {
				stalled = true;
				events.push({ t: t(), kind: "stall", idleSeconds: Math.round(idle) });
			}
			const action = nextAction({ persona, controls, idle, stallSeconds: opts.stallSeconds, random });
			const area = await playArea(page);
			if (action.type === "hold") {
				for (const k of action.keys) await page.keyboard.down(k);
				if (action.jumpAfterMs !== undefined && controls.jump) {
					await sleep(action.jumpAfterMs);
					await page.keyboard.press(controls.jump);
					await sleep(Math.max(0, action.ms - action.jumpAfterMs));
				} else {
					await sleep(action.ms);
				}
				for (const k of action.keys) await page.keyboard.up(k);
			} else if (action.type === "click_canvas") {
				await page.mouse.click(area.x + 10 + action.x * (area.w - 20), area.y + 10 + action.y * (area.h - 20));
			} else if (action.type === "click_button") {
				const pressed =
					(await pressButton((n) => START_TEXT.test(n))) ||
					(persona === "explorer" && (await pressButton((n) => !clicked.has(n))));
				if (pressed) await sleep(300);
			} else {
				await sleep(action.ms);
			}
			await backIfLeft();
			await drainHook();
			const before = Date.now() - lastProgress;
			await lookAndScore();
			if (Date.now() - lastProgress < before && stalled) stalled = false;
		}
		run.explored = seen.length;
		const fps = await page
			.evaluate(() => (window as unknown as { __playtesterFps?: number[] }).__playtesterFps ?? [])
			.catch(() => [] as number[]);
		fpsSamples.push(...fps.slice(2)); // skip the first seconds of loading
	} catch (e) {
		if (!closed) closed = "crashed";
		events.push({ t: t(), kind: "note", message: `run error: ${clip(e instanceof Error ? e.message : String(e))}` });
	} finally {
		finishing = true;
		await context.close().catch(() => {});
	}
	if (closed) run.endReason = closed;
	run.endedAt = t();
	events.push({ t: run.endedAt, kind: "done", reason: run.endReason });
	return { run, controls };
}

/**
 * One hook call as a shared event. goal and reached name a target (`goal` also adds it to the
 * report's targets); death and checkpoint keep the game's label as `where`.
 */
export function hookEvent(ev: { kind: string; where?: string; value?: number }, t: number, run: BotRun, report: WebReport): BotEvent {
	const kind = ev.kind as BotEvent["kind"];
	if ((kind === "goal" || kind === "reached") && ev.where !== undefined) {
		// A target reached without a goal call still counts as a target, so "reached in only some
		// runs" works for games that only emit reached. Own keys only: a goal named "constructor" is a goal.
		if (!Object.hasOwn(report.targets, ev.where)) report.targets[ev.where] = { kind };
		if (kind === "reached" && !Object.hasOwn(run.reached, ev.where)) run.reached[ev.where] = t;
		return { t, kind, target: ev.where };
	}
	if (kind === "death") run.deaths++;
	if (kind === "score") return { t, kind, value: ev.value };
	return { t, kind, where: ev.where };
}

/** Waits (up to 1.5 s) until the screen stops changing, e.g. a jump has landed. */
async function settle(page: Page, eye: Eye, threshold: number): Promise<void> {
	let prev = await eye.look(page);
	const until = Date.now() + 1500;
	while (Date.now() < until) {
		await sleep(150);
		const now = await eye.look(page);
		if (changedPixels(prev, now) <= threshold) return;
		prev = now;
	}
}

/** Holds each candidate key (and clicks once) and keeps the ones that visibly change the screen. */
async function learnControls(
	page: Page,
	eye: Eye,
	report: WebReport,
	noise: number,
): Promise<{ controls: Controls; threshold: number; notes: string }> {
	// Idle motion (animations) must not be taken for a control working.
	const threshold = noise * 2 + 3;
	const notes: string[] = [];

	const working: string[] = [];
	for (const [group, keys] of Object.entries(CONTROL_GROUPS)) {
		let groupWorked = false;
		for (const key of keys) {
			const before = await eye.look(page);
			let during: Thumb;
			if (key === "Click") {
				const area = await playArea(page);
				await page.mouse.click(area.x + area.w / 2, area.y + area.h / 2);
				await sleep(250);
				during = await eye.look(page);
			} else {
				await page.keyboard.down(key);
				await sleep(250);
				during = await eye.look(page);
				await page.keyboard.up(key);
			}
			const changed = changedPixels(before, during);
			notes.push(`${key} ${changed}`);
			if (changed > threshold) {
				working.push(key);
				groupWorked = true;
			}
			await settle(page, eye, threshold);
		}
		(groupWorked ? report.controls.worked : report.controls.nothing).push(group);
	}
	return { controls: controlsFrom(working), threshold, notes: notes.join(", ") };
}
