import { overview, type Overview } from "@/lib/overview.ts";

// What an account without reports sees: made-up tests of a made-up game, in the lines the plugin really
// prints, read by the same code as everyone's reports. The page says it's an example.
const HEAD = "[BotSpot] 1 bot, 3 runs (one window), 214 s (limit 270 s), ended: all_bots_done";
const NOT_TESTED = "  Not tested: fighting, buying, and anything behind a button or menu. Bots only walk, jump and use prompts.";
const CHEST = "  Never reached by any bot: Bonus Chest @ 0,89";
const SHOP = "  UI: Hud.ShopButton is partly off screen on a 1096x565 screen";
const ERROR = ["  1 unique error:", "    ServerScriptService.Game:190: attempt to index nil with 'Gems' (x2)"];

const runs = (impatient: string, deaths: [number, number, number]) => [
	`  Run 1 (goal_seeker): nothing_left_to_try at 96 s, ${deaths[0]} deaths, 41 areas explored, reached 12 targets`,
	`  Run 2 (explorer): nothing_left_to_try at 78 s, ${deaths[1]} deaths, 52 areas explored, reached 9 targets`,
	`  Run 3 (impatient): ${impatient} at 40 s, ${deaths[2]} deaths, 14 areas explored, reached 4 targets`,
];

// Newest first, with how many hours ago each one was.
const TESTS: [number, string[]][] = [
	[2, [HEAD, ...runs("nothing_left_to_try", [2, 0, 0]), CHEST, "  Death spots (x, z): near (8, 72) x2", SHOP, NOT_TESTED]],
	[26, [HEAD, ...runs("gave_up", [2, 2, 0]), CHEST, "  Death spots (x, z): near (8, 72) x4", "  Gave up spots (x, z): near (8, 8) x1", SHOP, NOT_TESTED]],
	[50, [HEAD, ...runs("gave_up", [3, 2, 0]), CHEST, "  Death spots (x, z): near (8, 72) x5", "  Gave up spots (x, z): near (8, 8) x1", ...ERROR, SHOP, NOT_TESTED]],
];

export function exampleOverview(now: number): Overview {
	const rows = TESTS.map(([hours, summary], i) => ({
		id: `example-${i}`,
		platform: "roblox",
		bot_count: 3,
		created_at: new Date(now - hours * 3_600_000).toISOString(),
		summary,
	}));
	return overview("Lava Obby", rows)!;
}
