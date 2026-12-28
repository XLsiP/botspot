import assert from "node:assert/strict";
import { test } from "node:test";
import { ago } from "../app/w/[ws]/reports/ago.ts";

test("a report's age reads like speech for a week, then becomes a date", () => {
	const now = Date.parse("2026-12-28T12:00:00Z");
	const at = (iso: string) => ago(iso, now);
	assert.equal(at("2026-12-28T11:59:30Z"), "Just now");
	assert.equal(at("2026-12-28T12:00:05Z"), "Just now"); // the database's clock can be a little ahead
	assert.equal(at("2026-12-28T11:59:00Z"), "1 minute ago");
	assert.equal(at("2026-12-28T09:30:00Z"), "2 hours ago");
	assert.equal(at("2026-12-27T11:00:00Z"), "1 day ago");
	assert.equal(at("2026-12-21T12:00:01Z"), "6 days ago");
	assert.equal(at("2026-12-21T12:00:00Z"), "21 Dec 2026");
});
