// A local stand-in for the site's upload API, for trying the Studio plugin's "Upload report" button
// and the web runner's --upload without Supabase or Stripe. Run: `npm run mock-upload` in site/.
//
// It checks every body with the real parseUpload (lib/upload.ts), so a body it accepts is one the
// real site accepts. Any well-formed key works (apt_ + 43 characters). Reports are kept in
// site/.mock-reports/ and shown, as text, at http://localhost:3000/w/local.
// Set MOCK_PLAN=free to see the "needs Pro" answer, PORT to use another port.
// Listens on this computer only (127.0.0.1 and ::1, so "localhost" works either way), never the network.

import { randomUUID } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";
import { keyFromAuthHeader } from "../lib/apiKeys.ts";
import { MAX_BODY_BYTES, parseUpload, type Upload } from "../lib/upload.ts";

const PORT = Number(process.env.PORT ?? 3000);
const FREE = process.env.MOCK_PLAN === "free";
const DIR = join(import.meta.dirname, "..", ".mock-reports");
const BASE = `http://localhost:${PORT}`;

type Stored = Upload & { id: string; createdAt: string };

mkdirSync(DIR, { recursive: true });
const reports = new Map<string, Stored>();
for (const file of readdirSync(DIR)) {
	if (!file.endsWith(".json")) continue;
	try {
		const r = JSON.parse(readFileSync(join(DIR, file), "utf8")) as Stored;
		const check = parseUpload(r);
		if (!check.ok || typeof r.id !== "string" || typeof r.createdAt !== "string") throw new Error(check.ok ? "no id" : check.error);
		reports.set(r.id, r);
	} catch (e) {
		console.warn(`[mock-upload] Skipped ${file}: ${e instanceof Error ? e.message : String(e)}`);
	}
}

function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function send(res: ServerResponse, status: number, type: string, body: string) {
	res.writeHead(status, { "content-type": type, "x-content-type-options": "nosniff" });
	res.end(body);
}

function json(res: ServerResponse, status: number, value: unknown) {
	send(res, status, "application/json", JSON.stringify(value));
}

function page(title: string, body: string): string {
	return `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;background:#f6f4ee;color:#1d1d1b}
pre{background:#1e1e1e;color:#ddd;padding:1rem;border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere}
li{margin:.4rem 0}.muted{color:#6b675e}a{color:#0b5fff}</style>
<p class="muted">Local mock of the upload API: nothing here leaves this computer.</p>${body}`;
}

// Resolves null once the body passes 2 MB; the rest is read and thrown away so the 413 still
// reaches the client instead of a dropped connection.
function readBody(req: IncomingMessage): Promise<string | null> {
	return new Promise((resolveBody, reject) => {
		let size = 0;
		const chunks: Buffer[] = [];
		req.on("data", (chunk: Buffer) => {
			size += chunk.length;
			if (size <= MAX_BODY_BYTES) chunks.push(chunk);
		});
		req.on("end", () => resolveBody(size > MAX_BODY_BYTES ? null : Buffer.concat(chunks).toString("utf8")));
		req.on("error", reject);
	});
}

/** Strips control characters (ANSI codes) before a game name goes to the terminal. */
function plain(text: string): string {
	return text.replace(/[\u0000-\u001f\u007f]/g, "?");
}

async function upload(req: IncomingMessage, res: ServerResponse) {
	const key = keyFromAuthHeader(req.headers.authorization ?? null);
	if (!key) return json(res, 401, { error: "Missing or malformed upload key. Send Authorization: Bearer apt_..." });
	if (FREE) return json(res, 402, { error: "Uploading reports needs the Pro or Studio plan." });

	const text = await readBody(req);
	if (text === null) return json(res, 413, { error: "Report too large (2 MB max)." });
	let body: unknown;
	try {
		body = JSON.parse(text);
	} catch {
		return json(res, 400, { error: "Body must be JSON." });
	}
	const parsed = parseUpload(body);
	if (!parsed.ok) return json(res, 400, { error: parsed.error });

	const stored: Stored = { ...parsed.upload, id: randomUUID(), createdAt: new Date().toISOString() };
	writeFileSync(join(DIR, `${stored.id}.json`), JSON.stringify(stored, null, "\t"));
	reports.set(stored.id, stored);
	const url = `${BASE}/w/local/reports/${stored.id}`;
	console.log(`[mock-upload] Stored ${stored.platform} report for "${plain(stored.game)}" (${stored.summary.length} lines): ${url}`);
	json(res, 201, { id: stored.id, url });
}

function list(res: ServerResponse) {
	const rows = [...reports.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
	const items = rows
		.map(
			(r) =>
				`<li><a href="/w/local/reports/${r.id}">${escapeHtml(r.game)}</a> <span class="muted">${r.platform}, ${escapeHtml(r.createdAt)}</span><br>${escapeHtml(r.summary[1] ?? r.summary[0])}</li>`,
		)
		.join("");
	send(
		res,
		200,
		"text/html; charset=utf-8",
		page("Reports (local)", `<h1>Reports</h1>${rows.length ? `<ol>${items}</ol>` : "<p>No uploads yet.</p>"}`),
	);
}

function show(res: ServerResponse, id: string, raw: boolean) {
	const r = reports.get(id);
	if (!r) return send(res, 404, "text/plain; charset=utf-8", "No such report.");
	if (raw) return json(res, 200, r.report);
	send(
		res,
		200,
		"text/html; charset=utf-8",
		page(
			r.game,
			`<p><a href="/w/local">All reports</a></p><h1>${escapeHtml(r.game)}</h1>
<p class="muted">${r.platform} report, ${escapeHtml(r.createdAt)}${r.formatVersion != null ? `, format v${r.formatVersion}` : ""}</p>
<pre>${escapeHtml(r.summary.join("\n"))}</pre><p><a href="/w/local/reports/${r.id}/raw">Raw report (JSON)</a></p>`,
		),
	);
}

const ALLOWED_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** "localhost:3000" -> "localhost", "[::1]:3000" -> "[::1]". Some clients leave the port out. */
function hostname(header: string | undefined): string {
	const h = (header ?? "").toLowerCase();
	return h.startsWith("[") ? h.slice(0, h.indexOf("]") + 1) : h.split(":")[0];
}

function handle(req: IncomingMessage, res: ServerResponse) {
	// Only this computer's own addresses: stops a web page from reading reports by DNS rebinding.
	if (!ALLOWED_HOSTS.has(hostname(req.headers.host))) return send(res, 403, "text/plain; charset=utf-8", `Only answers on localhost (got Host: ${plain(req.headers.host ?? "none")}).`);
	try {
		route(req, res);
	} catch (e) {
		console.error(`[mock-upload] ${req.method} ${req.url} failed: ${e instanceof Error ? e.message : String(e)}`);
		if (!res.headersSent) json(res, 500, { error: "Mock server error. See its terminal." });
	}
}

function route(req: IncomingMessage, res: ServerResponse) {
	const url = new URL(req.url ?? "/", BASE);
	const match = /^\/w\/local\/reports\/([0-9a-f-]{36})(\/raw)?$/.exec(url.pathname);
	if (req.method === "POST" && url.pathname === "/api/reports") {
		upload(req, res).catch((e) => json(res, 500, { error: `Mock server error: ${String(e)}` }));
	} else if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/w/local")) list(res);
	else if (req.method === "GET" && match) show(res, match[1], Boolean(match[2]));
	else send(res, 404, "text/plain; charset=utf-8", "Not found. Reports are at /w/local.");
}

createServer(handle)
	.on("error", (e) => {
		console.error(`[mock-upload] Couldn't listen on 127.0.0.1:${PORT}: ${e.message}. Is npm run dev running? Stop it or set PORT.`);
		process.exit(1);
	})
	.listen(PORT, "127.0.0.1", () => {
		console.log(`[mock-upload] Upload API stand-in on ${BASE}${FREE ? " (answering as a Free plan)" : ""}`);
		console.log(`[mock-upload] Any key shaped like apt_ + 43 characters works. Reports: ${BASE}/w/local`);
	});
// IPv6 too, for clients that resolve localhost to ::1. Optional: some computers have no IPv6.
createServer(handle)
	.on("error", (e: NodeJS.ErrnoException) => {
		if (e.code !== "EADDRNOTAVAIL" && e.code !== "EAFNOSUPPORT") {
			console.warn(`[mock-upload] Couldn't also listen on [::1]:${PORT} (${e.message}). Use http://127.0.0.1:${PORT} as the site.`);
		}
	})
	.listen(PORT, "::1");
