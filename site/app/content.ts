// Everything the page says about the product lives here, so copy edits don't touch layout code.
// Report lines are copied from what plugin/src/Summary.luau prints for the practice game
// (tests/PracticeRun.spec.luau). Don't add a line Summary can't print.

export const DOWNLOAD_URL = "/BotSpot.rbxm";
export const REPO_URL = "https://github.com/XLsiP/ai-playtester";

// The homepage's pictures (public/art/found-<id>.webp). Titles and bodies put the report lines in plain
// words; they can't say more than the lines do.
export const FOUND: { id: string; title: string; body: string; lines: string[]; alt: string }[] = [
	{
		id: "lava",
		title: "A jump nobody makes",
		body: "Four deaths at one lava gap, and no bot reached the chest.",
		lines: ["Death spots (x, z): near (8, 72) x4", "Never reached by any bot: Bonus Chest @ 0,89"],
		alt: "A blue bot falls into a wide lava gap while a sand-colored bot watches from the edge and a cream bot walks away. Four crosses mark deaths in the lava, and a chest sits on the far side.",
	},
	{
		id: "shop",
		title: "A shop that's hard to find",
		body: "The door faces away from spawn, so bots walk the long way around.",
		lines: ["Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 4 bots)"],
		alt: "A sand-colored bot shrugs beside a shop with no door on its side. A dotted trail leads around the building, where a blue bot is walking toward the lit doorway at the back.",
	},
	{
		id: "crate",
		title: "A reward that breaks",
		body: "Claiming the Daily Reward throws a script error instead of paying out.",
		lines: ["ServerScriptService.Game:190: attempt to index nil with 'Gems'"],
		alt: "A sand-colored bot reaches for a crate labeled Daily Reward, Claim. A sand-colored exclamation mark floats beside it and a blue bot looks on.",
	},
	{
		id: "buttons",
		title: "Buttons players can't use",
		body: "Shop hangs off the screen, and Help is too small for a thumb.",
		lines: ["UI: Hud.ShopButton is partly off screen", "UI: Hud.HelpButton is small to tap (20x20 px)"],
		alt: "A giant phone shows a game. Its Shop button sticks out past the right edge and a tiny help button is circled. A cream bot and a sand-colored bot stand on either side.",
	},
];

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
	{ title: "Download the plugin", body: "One file, BotSpot.rbxm." },
	{
		title: "Put it in your Plugins folder",
		body: "In Roblox Studio, open the Plugins tab, click Plugins Folder, and drop the file in.",
	},
	{
		title: "Restart Studio and open your place",
		body: "Look for the BotSpot button in the Plugins tab. Open View > Output too.",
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
