// Sends a report to the developer's account, only when they pass --upload.
// Contract: docs/upload-api.md. The site shows the lines this tool printed, never its own findings.

import { basename, dirname, resolve } from "node:path";

export const MAX_BODY_BYTES = 2_000_000;
const MAX_SUMMARY_LINES = 300;
const MAX_LINE_CHARS = 1000;
const MAX_GAME_CHARS = 100;
/** Build folders whose own name says nothing about the game. */
const GENERIC_FOLDERS = new Set(["dist", "build", "web", "public", "out", "html5", "export"]);

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

export function endpoint(site: string): Result<{ url: string }> {
	const address = site.trim().replace(/\/+$/, "");
	if (!address) return { ok: false, error: "Which site? Set PLAYTESTER_SITE or pass --site." };
	let parsed: URL;
	try {
		parsed = new URL(address);
	} catch {
		parsed = new URL("invalid:");
	}
	if (!/^https?:\/\/[^/\s]+/.test(address) || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
		return { ok: false, error: `The site's address must start with http:// or https:// (got "${site}").` };
	}
	// The key travels in a header, so plain http is only for this computer.
	if (parsed.protocol === "http:" && !LOCAL_HOSTS.has(parsed.hostname)) {
		return {
			ok: false,
			error: "Use https:// for a site that isn't on this computer (plain http would send your key unprotected).",
		};
	}
	return { ok: true, url: `${address}/api/reports` };
}

export function checkKey(key: string | undefined): Result<{ key: string }> {
	const k = (key ?? "").replace(/\s/g, "");
	if (!k) {
		return {
			ok: false,
			error: "--upload needs your upload key in PLAYTESTER_KEY (make one in the site's Settings > Upload keys).",
		};
	}
	if (!/^apt_[A-Za-z0-9_-]{43}$/.test(k)) {
		return { ok: false, error: "PLAYTESTER_KEY doesn't look like an upload key (apt_ followed by 43 characters)." };
	}
	return { ok: true, key: k };
}

export function defaultGameName(target: string, isFolder: boolean): string {
	if (!isFolder) {
		try {
			return new URL(target).host;
		} catch {
			return target;
		}
	}
	const full = resolve(target);
	const name = basename(full);
	return GENERIC_FOLDERS.has(name.toLowerCase()) ? `${basename(dirname(full))}/${name}` : name;
}

/** Lines past the API's limit are dropped, and the last line says how many, so the page never
 * looks complete when it isn't. */
export function uploadBody(report: unknown, lines: string[], game: string): string {
	const name = game.trim().slice(0, MAX_GAME_CHARS) || "Untitled game";
	const summary = lines.slice(0, MAX_SUMMARY_LINES).map((l) => l.slice(0, MAX_LINE_CHARS));
	if (lines.length > MAX_SUMMARY_LINES) {
		summary[MAX_SUMMARY_LINES - 1] = `... ${lines.length - MAX_SUMMARY_LINES + 1} more lines not uploaded (see the terminal)`;
	}
	return JSON.stringify({ platform: "web", game: name, summary, report });
}

export async function uploadReport(opts: {
	url: string;
	key: string;
	body: string;
	fetch?: typeof fetch;
}): Promise<{ ok: boolean; message: string }> {
	if (Buffer.byteLength(opts.body) > MAX_BODY_BYTES) {
		return { ok: false, message: "This report is over 2 MB, the site's limit. Try a shorter run (--time or --personas)." };
	}
	const site = new URL(opts.url).origin;
	let response: Response;
	try {
		response = await (opts.fetch ?? fetch)(opts.url, {
			method: "POST",
			headers: { authorization: `Bearer ${opts.key}`, "content-type": "application/json" },
			body: opts.body,
			signal: AbortSignal.timeout(30_000),
		});
	} catch (e) {
		const reason = e instanceof Error ? e.message : String(e);
		return { ok: false, message: `Couldn't reach ${site} (${reason}). Is the site running?` };
	}

	let data: { url?: unknown; error?: unknown } = {};
	try {
		const parsed: unknown = JSON.parse(await response.text());
		if (parsed && typeof parsed === "object") data = parsed as typeof data;
	} catch {
		// Not JSON (a proxy's error page, say): the messages below still say what happened.
	}
	if (response.status === 201) {
		if (typeof data.url === "string" && /^https?:\/\//.test(data.url)) return { ok: true, message: `Uploaded: ${data.url}` };
		return { ok: false, message: "The site said it saved the report but sent no report link. Check Reports on the site." };
	}
	const error = typeof data.error === "string" ? data.error : "the site sent no error message.";
	return { ok: false, message: `Upload failed (${response.status}): ${error}` };
}
