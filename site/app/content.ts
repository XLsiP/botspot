// Everything the page says about the product lives here, so copy edits don't touch layout code.
// Report lines are copied from what plugin/src/Summary.luau prints for the practice game
// (tests/PracticeRun.spec.luau). Don't add a line Summary can't print.

export const DOWNLOAD_URL = "/BotSpot.rbxm";
// Public: shown on the privacy and terms pages.
export const CONTACT_EMAIL = "botspothq@gmail.com";
export const LEGAL_UPDATED = "December 28, 2026";
export const REPO_URL = "https://github.com/XLsiP/ai-playtester";

// The homepage's full-screen scenes (public/video/<id>.mp4, public/art/scene-<id>.webp, each with a -tall version). Titles and bodies put the report lines in plain
// words; they can't say more than the lines do.
export const FOUND: { id: string; title: string; body: string; lines: string[]; alt: string }[] = [
	{
		id: "lava",
		title: "A jump nobody makes",
		body: "Four deaths at one lava gap, and no bot reached the chest.",
		lines: ["Death spots (x, z): near (8, 72) x4", "Never reached by any bot: Bonus Chest @ 0,89"],
		alt: "Bots run at a wide red lava gap, jump and fall short. White crosses mark where they died, a red bot watches, and the chest on the far side is never reached.",
	},
	{
		id: "shop",
		title: "A shop that's hard to find",
		body: "The door faces away from spawn, so bots walk the long way around.",
		lines: ["Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 4 bots)"],
		alt: "Bots stop at the blank wall of a shop, shrug, and walk all the way around to a door on the far side, leaving a dotted trail.",
	},
	{
		id: "crate",
		title: "A reward that breaks",
		body: "Claiming the Daily Reward throws a script error instead of paying out.",
		lines: ["ServerScriptService.Game:190: attempt to index nil with 'Gems'"],
		alt: "A yellow bot holds E to claim a daily reward. The crate rattles, then nothing comes out, and an exclamation mark appears.",
	},
	{
		id: "buttons",
		title: "Buttons players can't use",
		body: "Shop hangs off the screen, and Help is too small for a thumb.",
		lines: ["UI: Hud.ShopButton is partly off screen", "UI: Hud.HelpButton is small to tap (20x20 px)"],
		alt: "A blue bot leans in to look at a tiny help button on a giant phone, while a red bot looks up at a Shop button that sticks out past the screen's edge.",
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

// Same order, left to right, as the bots in public/art/player-bots.webp.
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

// One entry per tile in Install.tsx, which draws a picture for each, in this order.
export const INSTALL: { title: string; body: string; folders?: { on: string; how: string; path: string }[]; after?: string }[] = [
	{ title: "Get the plugin", body: "It's one small file, BotSpot.rbxm." },
	{
		title: "Drop it in your Plugins folder",
		// Paths, not Studio's Plugins Folder button: newer versions of Studio don't show one in the Plugins tab.
		body: "Open the folder where Roblox Studio looks for plugins, and put the file in it.",
		folders: [
			{ on: "Mac", how: "In Finder, press Cmd+Shift+G, paste this and press Return.", path: "~/Documents/Roblox/Plugins" },
			{ on: "Windows", how: "Press Windows+R, paste this and press Enter.", path: "%LOCALAPPDATA%\\Roblox\\Plugins" },
		],
		after: "Folder not found? Open the same path without Plugins, and make a folder called Plugins inside it.",
	},
	{
		title: "Restart Studio and click Run bots",
		body: "Open your game, then find Run bots in the Plugins tab. If Studio asks to let BotSpot change scripts, allow it: that's how the bots get in. The bots play for a few minutes and the report prints in the Output window. Can't see it? Choose Window\u00a0>\u00a0Output.",
	},
];

export const RULES: string[] = [
	"Bots only run inside a Studio test of your own place. Never on live servers, never with real accounts.",
	"Bots play like people: walking, jumping, holding prompts. No exploit tools.",
	"The bots clean up after themselves, even when a run fails. The only thing left in your place is a folder of saved reports, which you can delete.",
	"Every line in a report comes from something a bot actually did.",
	"Reports are saved in your place and only reach BotSpot if you upload them. Uploads go only to your own account, and nobody outside it can read one unless you send them a link.",
];
