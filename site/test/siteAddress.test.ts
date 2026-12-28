import assert from "node:assert/strict";
import { test } from "node:test";
import { siteAddress } from "../lib/siteAddress.ts";

const FALLBACK = "https://fallback.example";
const at = (h: Record<string, string>) => siteAddress(new Headers(h), FALLBACK);

test("uses the address the visitor is on, not the setting", () => {
	assert.equal(at({ host: "botspothq.vercel.app", "x-forwarded-proto": "https" }), "https://botspothq.vercel.app");
	assert.equal(at({ host: "internal", "x-forwarded-host": "botspothq.vercel.app" }), "https://botspothq.vercel.app");
	assert.equal(at({ host: "a.example", "x-forwarded-proto": "https,http" }), "https://a.example");
});

test("keeps http and the port on this computer", () => {
	assert.equal(at({ host: "localhost:3000" }), "http://localhost:3000");
	assert.equal(at({ host: "127.0.0.1:3103" }), "http://127.0.0.1:3103");
});

test("falls back when the host is missing or odd", () => {
	assert.equal(at({}), FALLBACK);
	assert.equal(at({ host: "evil.example/path?" }), FALLBACK);
	assert.equal(at({ host: "a@b.example" }), FALLBACK);
});
