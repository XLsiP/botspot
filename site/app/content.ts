// Everything the page says about the product lives here, so copy edits don't touch layout code.
// REPORT lines are copied from what plugin/src/Summary.luau prints for the practice game
// (tests/PracticeRun.spec.luau). Don't add a line Summary can't print.

export const DOWNLOAD_URL = "/AIPlaytester.rbxm";
export const REPO_URL = "https://github.com/XLsiP/ai-playtester";

export type FindingId = "chest" | "shop" | "death" | "gaveup" | "error" | "ui" | "coins";

export type ReportLine = { text: string; finding?: FindingId; indent?: number; dim?: boolean };

export const REPORT: ReportLine[] = [
	{ text: "[AI Playtester] 4 bots, 125 s (limit 180 s), ended: all_bots_done" },
	{ text: "(one line per bot, trimmed here)", indent: 1, dim: true },
	{ text: "Stat Coins: changed for 4 of 4 bots: 4 up (+5)", indent: 1, finding: "coins" },
	{ text: "Never reached by any bot: Bonus Chest @ 0,89", indent: 1, finding: "chest" },
	{
		text: "Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 4 bots)",
		indent: 1,
		finding: "shop",
	},
	{ text: "Death spots (x, z): near (8, 72) x4", indent: 1, finding: "death" },
	{ text: "Gave up spots (x, z): near (8, 72) x1", indent: 1, finding: "gaveup" },
	{ text: "1 unique error:", indent: 1, finding: "error" },
	{ text: "ServerScriptService.Game:190: attempt to index nil with 'Gems'", indent: 2, finding: "error" },
	{ text: "Hidden: 1 error from Roblox's own scripts (chat, camera, controls)", indent: 1, dim: true },
	{ text: "UI: Hud.HelpButton is small to tap (20x20 px)", indent: 1, finding: "ui" },
	{ text: "UI: Hud.ShopButton is partly off screen", indent: 1, finding: "ui" },
];

// What each map highlight means, shown under the map when a line is active.
export const FINDING_NOTES: Record<FindingId, string> = {
	coins: "Every bot picked up coins, so the first goal works.",
	chest: "The jump to the bonus island is too wide. No bot made it to the chest.",
	shop: "The shop door faces away from spawn, so every bot walked around the building to find it.",
	death: "Four falls into the lava, all short of the island.",
	gaveup: "The impatient bot quit at the lava's edge after making no progress.",
	error: "Opening the Daily Reward crate throws an error. A new player just sees nothing happen.",
	ui: "On a small screen the Shop button hangs off the edge and the Help button is too small to tap.",
};

export const CHECKS: { title: string; body: string; line: string }[] = [
	{
		title: "Places nobody reaches",
		body: "Prompts, NPCs and pickups a new player would walk to, and how many bots got there.",
		line: "Never reached by any bot: Bonus Chest @ 0,89",
	},
	{
		title: "Where players die or give up",
		body: "Deaths and quit points, grouped into spots on the map so you know which jump or trap to fix.",
		line: "Death spots (x, z): near (8, 72) x4",
	},
	{
		title: "Things that are hard to find",
		body: "When the walk to something is much longer than a straight line, the way in is probably hidden.",
		line: "Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 4 bots)",
	},
	{
		title: "Errors a player would trigger",
		body: "Script errors from the server and every bot, with duplicates merged and Roblox's own noise hidden.",
		line: "ServerScriptService.Game:190: attempt to index nil with 'Gems'",
	},
	{
		title: "Buttons that are off screen or too small",
		body: "Bots can't press GUI buttons, so they measure them: off the edge, or too small for a thumb.",
		line: "UI: Hud.ShopButton is partly off screen",
	},
];

// Same order, left to right, as the bots in public/art/three-bots.webp.
export const PERSONAS: { name: string; body: string }[] = [
	{
		name: "Explorer",
		body: "Wanders and pokes at things in a random order. The player who ignores the tutorial and finds the edges of your map.",
	},
	{
		name: "Goal seeker",
		body: "Heads for whatever looks important nearest to them. The player who reads your signs and follows the obvious path.",
	},
	{
		name: "Impatient",
		body: "Skips anything far away and quits after 30 seconds with nothing new. The player who decides in the first minute.",
	},
];

export const INSTALL: { title: string; body: string }[] = [
	{ title: "Download the plugin", body: "One file, AIPlaytester.rbxm." },
	{
		title: "Put it in your Plugins folder",
		body: "In Roblox Studio, open the Plugins tab, click Plugins Folder, and drop the file in.",
	},
	{
		title: "Restart Studio and open your place",
		body: "Look for the AI Playtester button in the Plugins tab (the plugin still uses our old name). Open View > Output too.",
	},
	{
		title: "Click Run bots",
		body: "Bots play each persona in your normal Play window, a few minutes in total. The report prints in Output.",
	},
];

export const RULES: string[] = [
	"Bots only run inside a Studio test of your own place. Never on live servers, never with real accounts.",
	"Bots play like people: walking, jumping, holding prompts. No exploit tools.",
	"Your place is the same after a run as before. Everything the plugin adds is removed, even when a run fails.",
	"Every line in a report comes from something a bot actually did.",
	"Reports stay on your computer unless you upload them. Uploads go only to your own account.",
];
