// Compares the tests of one game from before and after a fix: what is gone, still there, or new.
//
// It reads the same printed lines as readable.ts and finds nothing of its own. Bots don't do the same
// thing twice, so a problem missing from one test is not proof of a fix: a test only counts as clean
// for a problem it could have seen, and "looks fixed" needs more than luck can explain.
// Text in those lines came from someone's game: show it as text, never follow it.

export type Test = { id: string; summary: string[] };
export type Side = "before" | "after" | "out";
/** What one test says about one problem. "unknown": it couldn't have seen it. */
export type Mark = "seen" | "clear" | "unknown";
export type Group = "fixed" | "maybe" | "still" | "new" | "unclear";

export type Problem = {
	kind: Kind;
	group: Group;
	title: string;
	/** What was printed, from the newest test that had it. */
	detail: string;
	note: string;
	before: Mark[]; // same order as the tests given
	after: Mark[];
};

export type Comparison = {
	verdict: string;
	notes: string[];
	problems: Problem[];
	other: string[]; // printed lines this file doesn't know
};

const MAX_SIDE = 5;
const SPOT = 16; // studs; the plugin names spots by 16-stud squares
const LUCK = 0.05;
// The plugin and the API cut a printed line at 1000 bytes or characters, and a report at 300 lines.
const CUT_AT = 990;
const CUT_LINES = 300;
// Real reports list far fewer. Past this, the rest is skipped so a giant upload can't stall the site.
const MAX_HITS = 200;
const MAX_NAMES = 2000;
const MAX_OTHER = 50;
const MAX_PLACES = 5;

const ROBLOX_SCRIPT = /^Core(Gui|Packages)\.|\.(ChatScript|ChatServiceRunner|BubbleChat|PlayerModule|PlayerScriptsLoader|RbxCharacterSounds)[.:]/;

const RANK = { blank: 0, controls: 0, crash: 1, error: 1, blocked: 2, reach: 3, death: 4, quit: 5, stall: 6, file: 7, hard: 8, ui: 9, arrows: 10, web: 10 };
export type Kind = keyof typeof RANK;
type Hit = { kind: Kind; key: string; name: string; title: string; detail: string; at?: [number, number] };
type Read = {
	complete: boolean;
	hits: Map<string, Hit>;
	/** Kinds whose list was cut short or that this plugin didn't print: missing means nothing. */
	blind: Set<Kind>;
	/** Places this test says nothing about, by name. */
	untested: Set<string>;
	/** Some far-away places were counted but not named. */
	unnamedFar: boolean;
	setup: string | null;
	/** All deaths in the test, or null if a run's line didn't say. */
	deaths: number | null;
	/** Web games say so when the bots had no way to see deaths and goals. */
	tracked: boolean;
	other: string[];
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Four or more characters with one name print as "Wolf (several)", fewer as "Wolf @ 1,2".
const plainName = (name: string) => name.replace(/ @ -?\d+,-?\d+/, "").replace(/ \(several\)/, "");
const quote = (text: string) => JSON.stringify(text);

function read(summary: string[]): Read {
	const r: Read = { complete: summary.length < CUT_LINES, hits: new Map(), blind: new Set(["blocked", "controls", "arrows"]), untested: new Set(), unnamedFar: false, setup: null, deaths: 0, tracked: true, other: [] };
	const hit = (kind: Kind, name: string, title: string, detail: string, at?: [number, number]) => {
		const key = `${kind}|${name}${at ? `|${at}` : ""}`;
		if (r.hits.has(key)) return;
		if (r.hits.size >= MAX_HITS) r.complete = false;
		else r.hits.set(key, { kind, key, name, title, detail, at });
	};
	const untested = (key: string) => {
		if (r.untested.size >= MAX_NAMES) r.complete = false;
		else r.untested.add(key);
	};
	const list = (line: string, text: string, ...kinds: Kind[]) => {
		const items = text.split("; ").filter(Boolean);
		if (Buffer.byteLength(line) >= CUT_AT) {
			// The last name of a cut line is probably half a name.
			if (items.length > 1) items.pop();
			for (const k of kinds) r.blind.add(k);
		}
		return items;
	};
	const spots = (kind: "death" | "stall", line: string, text: string) => {
		const words = kind === "death" ? "Bots died" : "Bots got stuck";
		for (const item of list(line, text, kind)) {
			const m = /^near \((-?\d+), (-?\d+)\)/.exec(item);
			const name = item.replace(/ x\d+$/, "");
			if (/^\d+ more elsewhere$/.test(item)) r.blind.add(kind);
			else if (m) hit(kind, "", `${words} around x ${m[1]}, z ${m[2]}`, item, [Number(m[1]), Number(m[2])]);
			else hit(kind, name, name === "spot unknown" ? `${words}, place unknown` : `${words} at ${name}`, item);
		}
	};
	let played = 0;
	let cutOff = 0;

	for (let i = 0; i < summary.length; i++) {
		const line = summary[i]!;
		const text = line.trim();
		const subs: string[] = [];
		while (summary[i + 1]?.startsWith("    ")) subs.push(summary[++i]!.trim());
		let m: RegExpExecArray | null;

		if ((m = /^\[[^\]]*\] (.+), \S+ s \(limit (\S+) s\)/.exec(text))) {
			r.setup = `${m[1]}, ${m[2]} s limit`;
		} else if (/^\d+ unique errors?:$/.test(text) || text.startsWith("Broken files:")) {
			const kind = text.startsWith("Broken") ? "file" : "error";
			for (const sub of subs) {
				const message = sub.replace(/ \(x\d+\)$/, "");
				if (/^and \d+ more$/.test(sub)) r.blind.add(kind);
				else if (ROBLOX_SCRIPT.test(message)) continue; // newer plugins hide these, so gone isn't fixed
				// Line numbers move when code is edited, so numbers don't tell two errors apart.
				else hit(kind, message.replace(/\d+/g, "#"), kind === "file" ? "A file won't load" : "A script broke", message);
			}
		} else if (text === "What blocked bots:") {
			r.blind.delete("blocked");
			for (const sub of subs) {
				const at = /^\((-?\d+), (-?\d+)\), (?:against (.+?)(?: at \(-?\d+, -?\d+\))?: \d+ blocked walk)?/.exec(sub);
				if (/^and \d+ more$/.test(sub)) r.blind.add("blocked");
				else if (at?.[3]) hit("blocked", plainName(at[3]), `Bots couldn't get past ${quote(plainName(at[3]))}`, sub, [Number(at[1]), Number(at[2])]);
				else if (at) hit("blocked", "", `Bots couldn't get past a place around x ${at[1]}, z ${at[2]}`, sub, [Number(at[1]), Number(at[2])]);
				else r.other.push(sub);
			}
		} else if (text === "How bots died:") {
			// More about the deaths in "Death spots".
		} else {
			if (!readLine()) r.other.push(text);
			r.other.push(...subs);
		}

		function readLine(): boolean {
			let m: RegExpExecArray | null;
			if (text === "") return true;
			if ((m = /^(Run|Bot) (\d+) \([^)]*\): (\S+) at (\S+) s/.exec(text))) {
				const how = { gave_up: "gave up", left: "left", crashed: "crashed", page_closed: "had its page closed" }[m[3]!];
				played++;
				const died = /, (\d+) deaths?(?:,|$)/.exec(text);
				r.deaths = died && r.deaths !== null ? r.deaths + Number(died[1]) : null;
				if (how && m[3] !== "gave_up") cutOff++;
				if (m[3] === "gave_up") hit("quit", "", "Bots gave up early", `${m[1]} ${m[2]} ${how} at ${m[4]} s`);
				else if (how) hit("crash", "", "Bots were cut off by a crash or a closed game", `${m[1]} ${m[2]} ${how} at ${m[4]} s`);
			} else if (/^Run stopped early: |^No bot played/.test(text)) {
				r.complete = false;
			} else if ((m = /^Never reached by any bot: (.*)$/.exec(text))) {
				for (const item of list(line, m[1]!, "reach")) {
					const name = plainName(item);
					hit("reach", name, `Nobody reached ${quote(name)}`, item);
					// Whether a place is hard to find is only measured by bots that get there.
					untested(`hard|${name}`);
				}
			} else if ((m = /^(?:Not tried, so not tested|Far away, no walking path found) \([^)]*\): (.*)$/.exec(text))) {
				for (const item of list(line, m[1]!, "reach", "hard")) {
					if (/^and \d+ more$/.test(item)) r.unnamedFar = true;
					untested(`reach|${plainName(item)}`);
					untested(`hard|${plainName(item)}`);
				}
			} else if ((m = /^Hard to find \([^)]*\): (.*)$/.exec(text))) {
				for (const item of list(line, m[1]!, "hard")) {
					const name = plainName(item).replace(/ \([\d.]+x, [^()]*\)$/, "");
					hit("hard", name, `${quote(name)} is hard to find`, item);
				}
			} else if ((m = /^Death spots(?: \(x, z\))?: (.*)$/.exec(text))) {
				spots("death", line, m[1]!);
			} else if ((m = /^Stall spots \(x, z\): (.*)$/.exec(text))) {
				spots("stall", line, m[1]!);
			} else if ((m = /^Stalls: (.*)$/.exec(text))) {
				hit("stall", "", "Bots got stuck", m[1]!);
			} else if ((m = /^UI: (.*) is (partly off screen|completely off screen|small to tap|canvas wider than screen)/.exec(text))) {
				// Partly and completely off screen are one problem, better or worse.
				hit("ui", `${m[1]}|${m[2]!.replace(/^(partly|completely) /, "")}`, `${quote(m[1]!)} is ${m[2]}`, text.slice(4));
			} else if (text.startsWith("Never showed anything")) {
				r.complete = false; // nobody could have seen anything else
				hit("blank", "", "The game never showed anything", text);
			} else if (text.startsWith("No key or click changed the screen")) {
				r.blind.delete("controls");
				hit("controls", "", "Nothing the player pressed did anything", text);
			} else if (text.startsWith("Slow to load: ")) {
				hit("web", "load", "The game is slow to load", text);
			} else if (text.startsWith("Arrow keys did nothing")) {
				hit("arrows", "", "The arrow keys don't work", text);
			} else if (text.startsWith("Frame rate drops")) {
				hit("web", "frames", "The game stutters", text);
			} else if (text.startsWith("Not tested: ")) {
				r.blind.delete("blocked"); // printed by every plugin version that looks for blockers
			} else if (text.startsWith("Controls that worked: ")) {
				r.blind.delete("controls");
				if (/\barrow/i.test(text)) r.blind.delete("arrows");
			} else if (text.startsWith("Deaths and goals: not tracked")) {
				r.blind.add("death").add("reach");
				r.tracked = false;
			} else if (!/^(\[BotSpot\]|Game: |(Run|Bot) \d+ \(|Stat |Reached (in|by) only some |Gave up spots |Hidden: \d|Did nothing: |No problems found|Try more bots)/.test(text)) {
				return false;
			}
			return true;
		}
	}
	if (played === 0) r.deaths = null;
	// Bots that all crashed or were closed out didn't see the rest of the game.
	if (played > 0 && cutOff === played) r.complete = false;
	return r;
}

/** What a test could see at all, so its counts are only shown or compared when they mean something. */
export function scope(summary: string[]): Pick<Read, "complete" | "setup" | "deaths" | "tracked"> {
	const { complete, setup, deaths, tracked } = read(summary);
	return { complete, setup, deaths, tracked };
}

/**
 * One key for each place across all tests. Spots within 16 studs of each other are one place, and so are
 * spots with the same blocker, however many steps that takes: it can hide a fix but never invents one.
 */
function joinPlaces(reads: Read[]) {
	const spots = reads.flatMap((r) => [...r.hits.values()]).filter((h) => h.at);
	const parent = spots.map((_, i) => i);
	const root = (i: number): number => {
		while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
		return i;
	};
	for (let i = 0; i < spots.length; i++) {
		const a = spots[i]!;
		for (let j = 0; j < i; j++) {
			const b = spots[j]!;
			if (a.kind !== b.kind) continue;
			const near = Math.abs(a.at![0] - b.at![0]) <= SPOT && Math.abs(a.at![1] - b.at![1]) <= SPOT;
			if (near || (a.name !== "" && a.name === b.name)) parent[root(i)] = root(j);
		}
	}
	const keys = new Map(spots.map((h, i) => [h, `${h.kind}|place ${root(i)}`]));
	for (const r of reads) {
		const joined = new Map<string, Hit>();
		for (const h of r.hits.values()) {
			h.key = keys.get(h) ?? h.key;
			if (!joined.has(h.key)) joined.set(h.key, h);
		}
		r.hits = joined;
	}
}

/**
 * Bots rarely die on the same spot twice, so a spot that only one test had says little about a fix. Those
 * become one problem, "Bots died", which asks whether bots died at all. A spot that two or more tests had
 * stays its own problem, and so does a place the game itself named.
 */
function joinLoneDeaths(old: Read[], now: Read[]) {
	const all = [...old, ...now];
	const tests = new Map<string, number>();
	for (const r of all) for (const key of r.hits.keys()) tests.set(key, (tests.get(key) ?? 0) + 1);
	const lone = (h: Hit) => h.kind === "death" && (h.at !== undefined || h.name === "spot unknown") && tests.get(h.key) === 1;
	const places = (side: Read[]) => {
		const found = side.flatMap((r) => [...r.hits.values()].filter(lone).map((h) => h.detail));
		const more = found.length - MAX_PLACES;
		return [...found.slice(0, MAX_PLACES), ...(more > 0 ? [`and ${more} more`] : [])].join("; ") || "none";
	};
	const [before, after] = [places(old), places(now)];
	if (before === "none" && after === "none") return;
	const deaths = (side: Read[]) => side.map((r) => r.deaths ?? "?").join(", ");
	const counted = all.some((r) => r.deaths !== null) ? `Deaths in each test: ${deaths(old)} before; ${deaths(now)} after. ` : "";
	const detail = `${counted}Spots only one test had: before, ${before}. After, ${after}.`;
	for (const r of all) {
		if (![...r.hits.values()].some((h) => h.kind === "death") && !r.deaths) continue;
		for (const h of [...r.hits.values()]) if (lone(h)) r.hits.delete(h.key);
		r.hits.set("death", { kind: "death", key: "death", name: "", title: "Bots died", detail });
	}
}

function mark(r: Read, hit: Hit): Mark {
	if (r.hits.has(hit.key)) return "seen";
	return r.complete && !r.blind.has(hit.kind) && !r.untested.has(hit.key) ? "clear" : "unknown";
}

const count = (marks: Mark[], m: Mark) => marks.filter((x) => x === m).length;

/** How often luck alone would put every test that had the problem on one side (Fisher's exact test). */
export function luck(seen: number, sameSide: number, otherSide: number): number {
	let p = 1;
	for (let i = 0; i < seen; i++) p *= (sameSide - i) / (sameSide + otherSide - i);
	return p;
}

function judge(hit: Hit, before: Mark[], after: Mark[], unnamedFar: boolean, sameSetup: boolean): Pick<Problem, "group" | "note"> {
	const [b, a] = [count(before, "seen"), count(after, "seen")];
	const [knownB, knownA] = [b + count(before, "clear"), a + count(after, "clear")];
	if (b > 0 && a > 0) return { group: "still", note: "" };
	if (a > 0) {
		if (knownB === 0) return { group: "unclear", note: "It's there now, but no test from before the fix could check for it." };
		return {
			group: "new",
			note: luck(a, knownA, knownB) <= LUCK + 1e-9 ? "It never showed up before the fix." : "It may be new, or the tests before may have missed it.",
		};
	}
	if (knownA === 0) return { group: "unclear", note: "No test after the fix could check for it, so it may still be there." };
	if (luck(b, knownB, knownA) > LUCK + 1e-9) {
		return {
			group: "maybe",
			note: b < knownB ? "It came and went before the fix too, so this could be luck. More tests will tell." : "There are too few tests to be sure. Run the bots again.",
		};
	}
	if (!sameSetup) return { group: "maybe", note: "The tests weren't all set up the same way, so that could be the reason." };
	const place = hit.kind === "reach" || hit.kind === "hard";
	if (place && unnamedFar) {
		return { group: "maybe", note: "Tests after the fix also left some far-away places unnamed, and this could be one of them. Check that players can still walk there." };
	}
	return { group: "fixed", note: place || hit.kind === "ui" ? "This also happens if you moved, renamed or removed it." : "" };
}

function verdictOf(problems: Problem[]): string {
	const n = (g: Group) => problems.filter((p) => p.group === g).length;
	const say = (g: Group, one: string, many: string) => (n(g) === 0 ? [] : [`${n(g)} ${n(g) === 1 ? one : many}.`]);
	if (problems.length === 0) return "There are no problems to compare in these tests.";
	return [
		...say("fixed", "problem looks fixed", "problems look fixed"),
		...say("maybe", "hasn't shown up since the fix, but that could be luck", "haven't shown up since the fix, but that could be luck"),
		...say("still", "is still there", "are still there"),
		...say("new", "showed up only after the fix", "showed up only after the fix"),
		...say("unclear", "can't be compared yet", "can't be compared yet"),
	].join(" ");
}

/** Both lists oldest first. */
export function compare(before: Test[], after: Test[]): Comparison {
	// The plugin always uploads its newest report, so one test can be here twice. It's still one test.
	const known = new Set<string>();
	const fresh = (t: Test) => {
		const text = t.summary.join("\n");
		return known.has(text) ? false : known.add(text);
	};
	const old = before.filter(fresh).map((t) => read(t.summary));
	const now = after.filter(fresh).map((t) => read(t.summary));
	const all = [...old, ...now];
	const copies = before.length + after.length - all.length;
	joinPlaces(all);
	joinLoneDeaths(old, now);
	const setups = [...new Set(all.filter((r) => r.complete && r.setup).map((r) => r.setup!))];

	// Newest first, so the title and detail come from the newest test that had the problem.
	const hits = new Map<string, Hit>();
	for (const h of [...all].reverse().flatMap((r) => [...r.hits.values()])) if (!hits.has(h.key)) hits.set(h.key, h);
	const unnamedFar = now.some((r) => r.unnamedFar);
	const problems = [...hits.values()]
		.map((h) => {
			const marks = { before: old.map((r) => mark(r, h)), after: now.map((r) => mark(r, h)) };
			return { rank: RANK[h.kind], kind: h.kind, title: h.title, detail: h.detail, ...marks, ...judge(h, marks.before, marks.after, unnamedFar, setups.length <= 1) };
		})
		.sort((x, y) => x.rank - y.rank || count([...y.after, ...y.before], "seen") - count([...x.after, ...x.before], "seen"))
		.map(({ rank: _, ...p }): Problem => p);

	const notes: string[] = [];
	if (old.length < 3 || now.length < 3) {
		notes.push("Bots don't do the same thing twice. For an answer you can trust, compare at least 3 tests before the fix with 3 after.");
	}
	if (copies > 0) {
		notes.push(`${plural(copies, "upload")} ${copies === 1 ? "is a copy" : "are copies"} of another test here, so ${copies === 1 ? "it isn't" : "they aren't"} counted again.`);
	}
	const stopped = all.filter((r) => !r.complete).length;
	if (stopped > 0) {
		notes.push(`${plural(stopped, "test")} ${stopped === 1 ? "was" : "were"} cut short (stopped, crashed, stayed blank or too long to read in full). What ${stopped === 1 ? "it" : "they"} found counts. What ${stopped === 1 ? "it" : "they"} didn't find doesn't.`);
	}
	if (setups.length > 1) {
		notes.push(`These tests weren't all set up the same way (${setups.join("; ")}), and longer tests with more bots find more. Some differences may come from that.`);
	}
	const other = [...new Set(all.flatMap((r) => r.other))];
	if (other.length > MAX_OTHER) other.splice(MAX_OTHER, Infinity, `and ${other.length - MAX_OTHER} more lines, in the reports themselves`);
	return { verdict: verdictOf(problems), notes, problems, other };
}

/**
 * Which side each test is on. `ids` are newest first. The developer's own picks win; without any, `from`
 * (or the newest test) is the first test after the fix, with up to 5 tests on each side of that line.
 */
export function pickSides(ids: string[], picks: Record<string, unknown>, from?: unknown): Map<string, Side> {
	const isSide = (v: unknown): v is Side => v === "before" || v === "after" || v === "out";
	if (ids.some((id) => isSide(picks[id]))) {
		return new Map(ids.map((id) => [id, isSide(picks[id]) ? picks[id] : "out"]));
	}
	const first = Math.max(0, ids.indexOf(String(from)));
	return new Map(
		ids.map((id, i) => [id, i <= first ? (i > first - MAX_SIDE ? "after" : "out") : i <= first + MAX_SIDE ? "before" : "out"]),
	);
}
