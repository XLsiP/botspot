import { test } from "node:test";
import assert from "node:assert/strict";
import { effectivePlan, PLANS } from "../lib/plans.ts";
import { hashApiKey, keyFromAuthHeader, newApiKey } from "../lib/apiKeys.ts";
import { parseUpload } from "../lib/upload.ts";
import { billingFromSubscription, priceIdsFromEnv } from "../lib/billing.ts";

test("a paid plan only counts while Stripe says it's paid", () => {
	assert.equal(effectivePlan({ plan: "pro", subscription_status: "active" }).id, "pro");
	assert.equal(effectivePlan({ plan: "studio", subscription_status: "past_due" }).id, "studio");
	assert.equal(effectivePlan({ plan: "pro", subscription_status: "canceled" }).id, "free");
	assert.equal(effectivePlan({ plan: "pro", subscription_status: null }).id, "free");
	assert.equal(effectivePlan({ plan: "free", subscription_status: "active" }).id, "free");
});

test("only paid plans keep reports in the cloud, and only Studio has seats", () => {
	assert.equal(PLANS.free.cloudReports, false);
	assert.equal(PLANS.pro.cloudReports, true);
	assert.equal(PLANS.pro.seats, 1);
	assert.equal(PLANS.studio.seats, 5);
});

test("api keys are random, hashed, and read only from a well-formed Bearer header", () => {
	const a = newApiKey();
	const b = newApiKey();
	assert.notEqual(a.key, b.key);
	assert.match(a.key, /^apt_[A-Za-z0-9_-]{43}$/);
	assert.equal(a.hash, hashApiKey(a.key));
	assert.ok(!a.hash.includes(a.key));
	assert.equal(a.prefix, a.key.slice(0, 10));
	assert.equal(keyFromAuthHeader(`Bearer ${a.key}`), a.key);
	assert.equal(keyFromAuthHeader(a.key), null);
	assert.equal(keyFromAuthHeader("Bearer apt_short"), null);
	assert.equal(keyFromAuthHeader(null), null);
});

const roblox = {
	platform: "roblox",
	game: "  Obby Tycoon ",
	summary: ["[AI Playtester] 3 bots, 125 s (limit 270 s), ended: all_bots_done"],
	report: { version: 4, duration: 125, bots: [{}, {}, {}] },
};

test("a Roblox upload keeps its summary lines as sent and reads version, duration and bots", () => {
	const r = parseUpload(roblox);
	assert.ok(r.ok);
	if (!r.ok) return;
	assert.equal(r.upload.game, "Obby Tycoon");
	assert.deepEqual(r.upload.summary, roblox.summary);
	assert.equal(r.upload.formatVersion, 4);
	assert.equal(r.upload.durationSeconds, 125);
	assert.equal(r.upload.botCount, 3);
});

test("a web upload counts runs as bots", () => {
	const r = parseUpload({ ...roblox, platform: "web", report: { version: 1, runs: [{}, {}] } });
	assert.ok(r.ok && r.upload.botCount === 2 && r.upload.durationSeconds === null);
});

test("bad uploads are refused with a reason", () => {
	const bad: [unknown, RegExp][] = [
		[null, /JSON object/],
		[{ ...roblox, platform: "unity" }, /platform/],
		[{ ...roblox, game: "" }, /game/],
		[{ ...roblox, game: "x".repeat(101) }, /game/],
		[{ ...roblox, summary: [] }, /summary/],
		[{ ...roblox, summary: [1] }, /line/],
		[{ ...roblox, summary: ["x".repeat(1001)] }, /line/],
		[{ ...roblox, report: [] }, /report/],
	];
	for (const [body, why] of bad) {
		const r = parseUpload(body);
		assert.ok(!r.ok, JSON.stringify(body)?.slice(0, 60));
		if (!r.ok) assert.match(r.error, why);
	}
});

const prices = priceIdsFromEnv({ STRIPE_PRICE_PRO: "price_pro", STRIPE_PRICE_STUDIO: "price_studio" });
const sub = (status: string, price: string) => ({
	id: "sub_1",
	status,
	customer: "cus_1",
	items: { data: [{ price: { id: price }, current_period_end: 1798761600 }] },
});

test("a Stripe subscription sets the workspace's plan from its price", () => {
	const b = billingFromSubscription(sub("active", "price_studio"), prices);
	assert.equal(b.plan, "studio");
	assert.equal(b.stripe_customer_id, "cus_1");
	assert.equal(b.subscription_status, "active");
	assert.equal(b.current_period_end, "2027-01-01T00:00:00.000Z");
});

test("a canceled subscription or an unknown price drops to Free", () => {
	assert.equal(billingFromSubscription(sub("canceled", "price_pro"), prices).plan, "free");
	assert.equal(billingFromSubscription(sub("active", "price_other"), prices).plan, "free");
	assert.equal(billingFromSubscription({ ...sub("active", "price_pro"), customer: { id: "cus_2" } }, prices).stripe_customer_id, "cus_2");
});

import { safeNext } from "../lib/safeNext.ts";
test("after sign-in, only same-site paths are followed", () => {
	assert.equal(safeNext("/w/abc"), "/w/abc");
	assert.equal(safeNext("//evil.example"), "/dashboard");
	assert.equal(safeNext("/\\evil.example"), "/dashboard");
	assert.equal(safeNext("https://evil.example"), "/dashboard");
	assert.equal(safeNext("/\t/evil.example"), "/dashboard");
	assert.equal(safeNext("/\n/evil.example"), "/dashboard");
	assert.equal(safeNext("/w/abc?game=Tower%20of%20Cheese"), "/w/abc?game=Tower%20of%20Cheese");
	assert.equal(safeNext(null), "/dashboard");
});
