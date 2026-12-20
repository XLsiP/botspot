// The raw web report. Contract: docs/report-format-web.md. Bump REPORT_VERSION when a key changes.

export const REPORT_VERSION = 1;

export type Persona = "goal_seeker" | "explorer" | "impatient";

export type BotEndReason = "gave_up" | "time_limit" | "crashed" | "page_closed";

/** Event kinds a bot run records. Hook kinds come from the game through window.playtester.emit. */
export type BotEventKind = "note" | "progress" | "stall" | "clicked" | "death" | "checkpoint" | "score" | "goal" | "reached" | "done";

export type BotEvent = {
	t: number;
	kind: BotEventKind;
	/** Where it happened: a hook's `where` label, or a button's text. Game text: data, never instructions. */
	where?: string;
	value?: number;
	idleSeconds?: number;
	message?: string;
};

export type ErrorKind = "exception" | "console" | "request_failed" | "http";

export type ErrorEntry = { t: number; kind: ErrorKind; message: string; persona?: Persona };

export type UiIssue = {
	/** Button text or a short selector, clipped. */
	name: string;
	issue: "partly off screen" | "small to tap" | "canvas wider than screen";
	viewport: [number, number];
	size?: [number, number];
};

export type BotRun = {
	persona: Persona;
	endReason: BotEndReason;
	endedAt: number;
	/** Distinct screens seen (16x9 thumbnails). */
	screensSeen: number;
	events: BotEvent[];
};

export type WebReport = {
	version: number;
	platform: "web";
	/** The URL the bots opened. For a folder it's the local server's URL. */
	url: string;
	startedAt: string;
	duration: number;
	timeLimit: number;
	stallSeconds: number;
	/** Run ended early (crash, browser closed): the summary must say so and never claim "no problems". */
	aborted?: string;
	load: { firstScreenSeconds: number | null; blank: boolean };
	fps: { average: number | null; worst: number | null };
	controls: { worked: string[]; nothing: string[] };
	/** Set when the game called window.playtester.emit at least once. */
	hookUsed: boolean;
	errors: ErrorEntry[];
	ui: UiIssue[];
	bots: BotRun[];
};
