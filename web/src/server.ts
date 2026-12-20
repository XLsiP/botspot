// Serves one folder on 127.0.0.1 only, for one run. Never serves a file outside the folder.

import { createServer, type Server } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const TYPES: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".mjs": "text/javascript",
	".css": "text/css",
	".json": "application/json",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".svg": "image/svg+xml",
	".webp": "image/webp",
	".mp3": "audio/mpeg",
	".ogg": "audio/ogg",
	".wav": "audio/wav",
	".wasm": "application/wasm",
	".pck": "application/octet-stream",
	".data": "application/octet-stream",
	".ttf": "font/ttf",
	".woff2": "font/woff2",
};

/** Maps a URL path to a file inside root, or null when it would leave root. Pure, so it's testable. */
export function safePath(root: string, urlPath: string): string | null {
	let decoded: string;
	try {
		decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
	} catch {
		return null;
	}
	if (decoded.includes("\0")) return null;
	const base = resolve(root);
	const full = resolve(join(base, decoded));
	if (full !== base && !full.startsWith(base + sep)) return null;
	return full;
}

export type LocalServer = { url: string; close: () => Promise<void> };

export async function serveFolder(root: string): Promise<LocalServer> {
	const server: Server = createServer(async (req, res) => {
		let file = safePath(root, req.url ?? "/");
		if (!file) {
			res.writeHead(403).end();
			return;
		}
		try {
			if ((await stat(file)).isDirectory()) file = join(file, "index.html");
			const body = await readFile(file);
			// No COOP/COEP headers: they'd block games that load scripts from a CDN. Godot builds with
			// threads need them; serve those yourself and pass the localhost URL instead.
			res.writeHead(200, {
				"Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
				"Cache-Control": "no-store",
			});
			res.end(body);
		} catch {
			res.writeHead(404).end();
		}
	});
	await new Promise<void>((ok, fail) => {
		server.once("error", fail);
		server.listen(0, "127.0.0.1", () => ok());
	});
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("local server has no port");
	return {
		url: `http://127.0.0.1:${address.port}/`,
		close: () => new Promise((ok) => server.close(() => ok())),
	};
}

/** The product rule: bots only play the developer's own game. Remote URLs need an explicit claim. */
export function allowedUrl(raw: string, iOwnThisGame: boolean): { ok: true; url: URL } | { ok: false; reason: string } {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		return { ok: false, reason: `not a URL or folder: ${raw}` };
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		return { ok: false, reason: `only http and https URLs are supported (got ${url.protocol})` };
	}
	const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
	if (!local && !iOwnThisGame) {
		return {
			ok: false,
			reason:
				`${url.hostname} is not on this computer. Bots only play games you own. ` +
				"If this is your game, run again with --i-own-this-game.",
		};
	}
	return { ok: true, url };
}
