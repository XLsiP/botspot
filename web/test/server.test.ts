import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { allowedUrl, safePath } from "../src/server.ts";

const root = resolve("/tmp/game");

test("paths inside the folder are served", () => {
	assert.equal(safePath(root, "/"), root);
	assert.equal(safePath(root, "/sfx/jump.mp3?v=2"), join(root, "sfx/jump.mp3"));
});

test("paths that leave the folder are refused", () => {
	assert.equal(safePath(root, "/../etc/passwd"), null);
	assert.equal(safePath(root, "/%2e%2e/%2e%2e/etc/passwd"), null);
	assert.equal(safePath(root, "/..%2fsecret"), null);
	assert.equal(safePath(root, "/a%00.html"), null);
	assert.equal(safePath(root, "/%E0%A4%A"), null);
	assert.equal(safePath("/tmp/game", "/../game-other/x"), null);
});

test("localhost URLs are allowed", () => {
	assert.ok(allowedUrl("http://localhost:5173/", false).ok);
	assert.ok(allowedUrl("http://127.0.0.1:8080/index.html", false).ok);
	assert.ok(allowedUrl("http://[::1]:3000/", false).ok);
});

test("other hosts need --i-own-this-game", () => {
	const r = allowedUrl("https://example.itch.io/game", false);
	assert.equal(r.ok, false);
	assert.ok(allowedUrl("https://example.itch.io/game", true).ok);
});

test("non-web schemes are refused even with the flag", () => {
	assert.equal(allowedUrl("file:///etc/passwd", true).ok, false);
	assert.equal(allowedUrl("javascript:alert(1)", true).ok, false);
});
