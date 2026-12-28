import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newApiKey } from "../lib/apiKeys.ts";
import { PLACEHOLDER, pluginWithKey, setupPrompt } from "../lib/setupPrompt.ts";

const { rbxmx } = JSON.parse(readFileSync(new URL("../lib/setupPlugin.json", import.meta.url), "utf8")) as { rbxmx: string };
const SITE = "https://botspothq.vercel.app";

test("a key goes into the plugin once, and nothing else changes", () => {
	const { key } = newApiKey();
	const out = pluginWithKey(rbxmx, key);
	assert.ok(out.startsWith("<roblox"));
	assert.ok(out.includes(`return "${key}"`));
	assert.equal(out.replace(key, PLACEHOLDER), rbxmx);
	assert.ok(out.length > 50_000, "the prompt says over 50 KB");
});

test("only a real key goes into the plugin", () => {
	assert.throws(() => pluginWithKey(rbxmx, `apt_"]]><Item`));
	assert.throws(() => pluginWithKey("<roblox/>", newApiKey().key));
});

test("the text plugin is built from the same source as the repo's", () => {
	for (const f of ["SetupKey", "UploadPanel", "Upload", "CurrentPlace", "Runner", "Config", "Payload/BotServer", "Payload/BotClient"]) {
		const source = readFileSync(new URL(`../../plugin/src/${f}.luau`, import.meta.url), "utf8");
		assert.ok(rbxmx.replaceAll("]]]]><![CDATA[>", "]]>").includes(source), `${f} is stale: run npm run plugin`);
	}
});

test("the prompt carries this person's key and this site, for both kinds of computer", () => {
	const a = setupPrompt({ site: SITE, key: newApiKey().key });
	const { key } = newApiKey();
	const b = setupPrompt({ site: SITE, key });
	assert.notEqual(a, b);
	assert.equal(b.split(key).length - 1, 3); // the details, the Mac command, the Windows command
	assert.ok(b.includes(`-o ~/Documents/Roblox/Plugins/BotSpot.rbxmx ${SITE}/api/plugin`));
	assert.ok(b.includes(`-o "$env:LOCALAPPDATA\\Roblox\\Plugins\\BotSpot.rbxmx" ${SITE}/api/plugin`));
	assert.ok(b.includes("wait for my go-ahead"));
	assert.ok(b.indexOf("wait for my go-ahead") < b.indexOf("do the clicking too"), "asks before it clicks anything");
	assert.ok(!/undefined|\[object|\$\{/.test(b));
});
