import assert from "node:assert/strict";
import { test } from "node:test";
import { isShareToken, shareUrl } from "../lib/share.ts";

const TOKEN = "0123456789abcdef0123456789abcdef";

test("a share link is the site, /r/ and the code", () => {
	assert.equal(shareUrl("https://example.com", TOKEN), `https://example.com/r/${TOKEN}`);
});

test("only codes the database could have made are looked up", () => {
	assert.equal(isShareToken(TOKEN), true);
	for (const bad of ["", TOKEN.slice(1), `${TOKEN}0`, TOKEN.toUpperCase(), `${TOKEN}\n`, "../../../../dashboard/aaaaaaaaaaa"]) {
		assert.equal(isShareToken(bad), false, JSON.stringify(bad));
	}
});
