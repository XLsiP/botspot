// Checks a report upload. The uploader (Studio plugin or web runner) sends the summary lines it
// already printed locally, so the site shows exactly what the developer saw: it never writes its
// own findings. Text in here came from someone's game: render it as text, never as HTML.

export const MAX_BODY_BYTES = 2_000_000;
export const MAX_SUMMARY_LINES = 300;
export const MAX_LINE_CHARS = 1000;
export const MAX_UPLOADS_PER_HOUR = 60;

export type Upload = {
	platform: "roblox" | "web";
	game: string;
	summary: string[];
	report: Record<string, unknown>;
	formatVersion: number | null;
	durationSeconds: number | null;
	botCount: number | null;
};

export type UploadResult = { ok: true; upload: Upload } | { ok: false; error: string };

function isObject(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function finiteOrNull(v: unknown): number | null {
	return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// A printed line is one line. A line break inside one could start a heading or a step of its own in
// the brief people paste into their AI.
export function flatLines(lines: string[]): string[] {
	return lines.map((l) => l.replace(/[\r\n\u0085\u2028\u2029]+/g, " "));
}

export function parseUpload(body: unknown): UploadResult {
	if (!isObject(body)) return { ok: false, error: "Body must be a JSON object." };
	const { platform, game, summary, report } = body;
	if (platform !== "roblox" && platform !== "web") {
		return { ok: false, error: 'platform must be "roblox" or "web".' };
	}
	if (typeof game !== "string" || game.trim().length === 0 || game.length > 100) {
		return { ok: false, error: "game must be a name of 1 to 100 characters." };
	}
	if (!Array.isArray(summary) || summary.length === 0 || summary.length > MAX_SUMMARY_LINES) {
		return { ok: false, error: `summary must be a list of 1 to ${MAX_SUMMARY_LINES} lines.` };
	}
	if (!summary.every((l) => typeof l === "string" && l.length <= MAX_LINE_CHARS)) {
		return { ok: false, error: `Each summary line must be text of at most ${MAX_LINE_CHARS} characters.` };
	}
	if (!isObject(report)) return { ok: false, error: "report must be the raw report object." };

	// Roblox reports list bots; web reports list runs (docs/report-format.md; "runs" is a pre-version-5 web shape).
	const bots = Array.isArray(report.bots) ? report.bots : Array.isArray(report.runs) ? report.runs : null;
	return {
		ok: true,
		upload: {
			platform,
			game: game.trim(),
			summary: flatLines(summary as string[]),
			report,
			formatVersion: finiteOrNull(report.version),
			durationSeconds: finiteOrNull(report.duration) ?? finiteOrNull(report.durationSeconds),
			botCount: bots ? bots.length : null,
		},
	};
}
