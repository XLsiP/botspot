import { test } from "node:test";
import assert from "node:assert/strict";
import * as s from "../lib/signIn.ts";

test("only providers switched on in Supabase get a button, and all do when it can't say", () => {
	assert.deepEqual(s.enabledProviders({ external: { google: true, github: false, discord: true, apple: true } }), ["google", "discord"]);
	assert.deepEqual(s.enabledProviders({ external: { email: true } }), []);
	assert.deepEqual(s.enabledProviders(null), s.ALL_PROVIDERS);
	assert.deepEqual(s.enabledProviders({}), s.ALL_PROVIDERS);
	assert.equal(s.isProvider("google"), true);
	assert.equal(s.isProvider("toString"), false);
	assert.equal(s.isProvider("azure"), false);
});

test("a crafted link can't put its own words on the sign-in page", () => {
	assert.equal(s.problemText("Call this number"), undefined);
	assert.equal(s.problemText("constructor"), undefined);
	assert.match(s.problemText("wrong") ?? "", /don't match/);
});

test("emails and passwords are checked before they're sent", () => {
	assert.equal(s.cleanEmail("  You@Example.com "), "you@example.com");
	assert.equal(s.cleanEmail("you@example"), null);
	assert.equal(s.cleanEmail(null), null);
	assert.equal(s.passwordProblem("1234567"), "short_password");
	assert.equal(s.passwordProblem("12345678"), null);
	assert.equal(s.passwordProblem("é".repeat(37)), "long_password");
});

test("each problem is named, and an outage never reads as a wrong password", () => {
	assert.equal(s.signInProblem({ code: "invalid_credentials", status: 400 }), "wrong");
	assert.equal(s.signInProblem({ status: 503 }), "down");
	assert.equal(s.signInProblem({ status: 429 }), "too_many");
	assert.equal(s.savePasswordProblem({ code: "same_password", status: 422 }), "same_password");
	const back = (q: string) => s.returnProblem(new URLSearchParams(q));
	assert.equal(back("token_hash=x&type=email"), "link");
	assert.equal(back("error=access_denied&error_code=otp_expired"), "link");
	assert.equal(back("error=access_denied"), "cancelled");
	assert.equal(back("code=x&from=email"), "link_browser");
	assert.equal(back("code=x"), "unfinished");
});

test("the homepage notices a session cookie, whole or split, and nothing that only looks like one", () => {
	assert.equal(s.looksSignedIn("sb-abc-auth-token=base64-x"), true);
	assert.equal(s.looksSignedIn("theme=dark; sb-abc-auth-token.0=base64-x; sb-abc-auth-token.1=y"), true);
	assert.equal(s.looksSignedIn(""), false);
	assert.equal(s.looksSignedIn("sb-abc-auth-token="), false);
	assert.equal(s.looksSignedIn("sb-abc-auth-token=; theme=dark"), false);
	// Left behind by a Google sign-in that was started and never finished.
	assert.equal(s.looksSignedIn("sb-abc-auth-token-code-verifier=x"), false);
});
