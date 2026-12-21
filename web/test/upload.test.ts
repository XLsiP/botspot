import { test } from "node:test";
import assert from "node:assert/strict";
import { checkKey, defaultGameName, endpoint, uploadBody, uploadReport } from "../src/upload.ts";

const KEY = "apt_" + "a".repeat(40) + "b-_";

test("endpoint adds /api/reports and refuses non-http addresses", () => {
	assert.deepEqual(endpoint("http://localhost:3000/"), { ok: true, url: "http://localhost:3000/api/reports" });
	assert.equal(endpoint("botspot.gg").ok, false);
	assert.equal(endpoint("ftp://x.y").ok, false);
	assert.deepEqual(endpoint("https://botspot.gg"), { ok: true, url: "https://botspot.gg/api/reports" });
	assert.equal(endpoint("http://botspot.gg").ok, false);
	assert.equal(endpoint("http://localhost.evil.com").ok, false);
	assert.equal(endpoint("http://127.0.0.1:3001").ok, true);
	assert.equal(endpoint("").ok, false);
});

test("checkKey wants apt_ plus 43 characters and names PLAYTESTER_KEY when missing", () => {
	assert.deepEqual(checkKey(` ${KEY}\n`), { ok: true, key: KEY });
	const missing = checkKey(undefined);
	assert.equal(missing.ok, false);
	assert.match(missing.ok ? "" : missing.error, /PLAYTESTER_KEY/);
	assert.deepEqual(checkKey(KEY.slice(0, 10) + " " + KEY.slice(10)), { ok: true, key: KEY });
	assert.equal(checkKey("apt_short").ok, false);
	assert.equal(checkKey("apt_" + "a".repeat(42) + "!").ok, false);
});

test("default game name is the folder name or the URL's host", () => {
	assert.equal(defaultGameName("practice-game", true), "practice-game");
	assert.equal(defaultGameName("/home/me/games/space-run/dist/", true), "space-run/dist");
	assert.equal(defaultGameName("http://localhost:5173/play", false), "localhost:5173");
});

test("body sends the printed lines and the raw report unchanged, capped to the API limits", () => {
	const lines = Array.from({ length: 305 }, (_, i) => `line ${i + 1}`);
	lines[0] = "x".repeat(1200);
	const report = { version: 1, runs: [{}], extra: {} };
	const body = JSON.parse(uploadBody(report, lines, "  Space Run  "));
	assert.equal(body.platform, "web");
	assert.equal(body.game, "Space Run");
	assert.equal(body.summary.length, 300);
	assert.equal(body.summary[0].length, 1000);
	assert.equal(body.summary[298], "line 299");
	assert.equal(body.summary[299], "... 6 more lines not uploaded (see the terminal)");
	assert.deepEqual(body.report, report);
	assert.equal(JSON.parse(uploadBody(report, ["a"], " ")).game, "Untitled game");
	assert.equal(JSON.parse(uploadBody(report, ["a"], "g".repeat(150))).game.length, 100);
});

function fakeFetch(status: number, body: string, seen: { url?: string; init?: RequestInit } = {}) {
	return (async (url: string, init: RequestInit) => {
		seen.url = url;
		seen.init = init;
		return new Response(body, { status });
	}) as unknown as typeof fetch;
}

test("upload posts with the key and returns the report link", async () => {
	const seen: { url?: string; init?: RequestInit } = {};
	const result = await uploadReport({
		url: "http://localhost:3000/api/reports",
		key: KEY,
		body: "{}",
		fetch: fakeFetch(201, JSON.stringify({ id: "1", url: "http://localhost:3000/w/local/reports/1" }), seen),
	});
	assert.deepEqual(result, { ok: true, message: "Uploaded: http://localhost:3000/w/local/reports/1" });
	assert.equal(seen.url, "http://localhost:3000/api/reports");
	assert.equal(seen.init?.method, "POST");
	assert.equal((seen.init?.headers as Record<string, string>).authorization, `Bearer ${KEY}`);
});

test("upload passes the site's error through, and says so when there is none", async () => {
	const plan = await uploadReport({
		url: "http://x.test/api/reports",
		key: KEY,
		body: "{}",
		fetch: fakeFetch(402, JSON.stringify({ error: "Uploading reports needs the Pro or Studio plan." })),
	});
	assert.deepEqual(plan, { ok: false, message: "Upload failed (402): Uploading reports needs the Pro or Studio plan." });
	const html = await uploadReport({ url: "http://x.test/api/reports", key: KEY, body: "{}", fetch: fakeFetch(502, "<html>") });
	assert.deepEqual(html, { ok: false, message: "Upload failed (502): the site sent no error message." });
	const noLink = await uploadReport({ url: "http://x.test/api/reports", key: KEY, body: "{}", fetch: fakeFetch(201, "{}") });
	assert.equal(noLink.ok, false);
	const emptyLink = await uploadReport({
		url: "http://x.test/api/reports",
		key: KEY,
		body: "{}",
		fetch: fakeFetch(201, JSON.stringify({ url: "" })),
	});
	assert.equal(emptyLink.ok, false);
});

test("upload explains an unreachable site instead of throwing", async () => {
	const down = (async () => {
		throw new TypeError("fetch failed");
	}) as unknown as typeof fetch;
	const result = await uploadReport({ url: "http://localhost:3000/api/reports", key: KEY, body: "{}", fetch: down });
	assert.equal(result.ok, false);
	assert.match(result.message, /Couldn't reach http:\/\/localhost:3000/);
});

test("a body over 2 MB is refused before sending", async () => {
	let called = false;
	const result = await uploadReport({
		url: "http://x.test/api/reports",
		key: KEY,
		body: "x".repeat(2_000_001),
		fetch: (async () => {
			called = true;
			return new Response("{}", { status: 201 });
		}) as unknown as typeof fetch,
	});
	assert.equal(result.ok, false);
	assert.equal(called, false);
});
