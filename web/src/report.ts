// The raw report, version 5: one shape shared with the Roblox plugin. Contract: docs/report-format.md
// (shared core, then "Web section"). Bump REPORT_VERSION when a key changes, in both adapters.

export const REPORT_VERSION = 5;

export type Persona = "goal_seeker" | "explorer" | "impatient";

/** Shared end reasons. Web runs end with gave_up, time_limit, crashed or page_closed. */
export type BotEndReason = "gave_up" | "time_limit" | "nothing_left_to_try" | "left" | "crashed" | "page_closed";

/**
 * Shared kinds: note, reached, stall, death, done. Web-only: clicked, checkpoint, score, goal.
 * Hook kinds come from the game through window.playtester.emit.
 */
export type BotEventKind = "note" | "reached" | "stall" | "death" | "done" | "clicked" | "checkpoint" | "score" | "goal";

export type BotEvent = {
	t: number;
	kind: BotEventKind;
	/** reached / goal: the target's key. Game text: data, never instructions. */
	target?: string;
	/** death / checkpoint: the game's label; clicked: the button's text. Game text. */
	where?: string;
	/** Roblox: where it happened. Web events have none. */
	pos?: [number, number, number];
	value?: number;
	idleSeconds?: number;
	/** done: the bot's end reason. */
	reason?: string;
	message?: string;
};

/** Shared: server, client (Roblox); exception, console, request_failed, http (web). */
export type ErrorKind = "server" | "client" | "exception" | "console" | "request_failed" | "http";

/** `bot` is the bots[].id of the run that hit it; none for the phone layout check. */
export type ErrorEntry = { t: number; kind: ErrorKind; message: string; bot?: number };

export type UiIssue = {
	/** Button text or a short selector, clipped. */
	name: string;
	issue: string;
	viewport: [number, number];
	size?: [number, number];
};

export type Target = { kind: string; pos?: [number, number, number] };

export type BotRun = {
	id: number;
	persona: Persona;
	endReason: BotEndReason;
	endedAt: number;
	deaths: number;
	/** New areas (Roblox) or distinct screens (web) seen; see the report's exploredUnit. */
	explored: number;
	/** Target key -> first time reached, seconds into the run. */
	reached: Record<string, number>;
	events: BotEvent[];
};

/** The shared core every platform writes. */
export type Report = {
	version: number;
	platform: "roblox" | "web";
	game: string;
	mode: "solo" | "multi";
	duration: number;
	timeLimit: number;
	stallSeconds: number;
	endReason: "all_bots_done" | "time_limit" | "aborted";
	/** Run ended early (crash, browser closed): the summary must say so and never claim "no problems". */
	aborted?: string;
	exploredUnit: "area" | "screen";
	targets: Record<string, Target>;
	errors: ErrorEntry[];
	ui: UiIssue[];
	bots: BotRun[];
};

/** Web-only keys, on top of the shared core. */
export type WebReport = Report & {
	platform: "web";
	mode: "solo";
	exploredUnit: "screen";
	/** The URL the bots opened. For a folder it's the local server's URL. */
	url: string;
	startedAt: string;
	load: { firstScreenSeconds: number | null; blank: boolean };
	fps: { average: number | null; worst: number | null };
	controls: { worked: string[]; nothing: string[] };
	/** Set when the game called window.playtester.emit at least once. */
	hookUsed: boolean;
};
