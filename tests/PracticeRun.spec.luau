-- One hand-written report shaped like a normal run of the practice game (testgame/), checked
-- against every trap in CLAUDE.md's trap list. If Summary stops printing a trap's line, this fails.
-- It can't prove the bots behave: that still needs a Studio run. It proves the summary would say so.
local Summary = require("../plugin/src/Summary")

local CHEST = "Bonus Chest @ 0,85"
local CRATE = "Daily Reward @ -30,-25"
local SHOP = "Shop @ 35,-33"
local GUIDE = "Guide @ -25,10"
local COIN = "Coin1 @ 22,0"

local function quester(id: number, persona: string, overrides: { [string]: any }?): { [string]: any }
	local b: { [string]: any } = {
		id = id,
		persona = persona,
		endReason = "nothing_left_to_try",
		endedAt = 120,
		deaths = 0,
		cellsVisited = 30,
		reached = { [CRATE] = 10, [SHOP] = 40, [GUIDE] = 20, [COIN] = 5 },
		statsStart = { Coins = 0 },
		statsEnd = { Coins = 5 },
		errors = {},
		path = { { 1, 0, 3, 0 }, { 120, 30, 3, -30 } },
		events = {
			{ kind = "reached", target = SHOP, via = "path", detour = 1.5 },
			{ kind = "reached", target = GUIDE, via = "path", detour = 1.1 },
			{ kind = "reached", target = COIN, via = "path", detour = 1.0 },
			-- The jump to the bonus island falls short into the lava (z 60 to 69).
			{ kind = "death", pos = { 2, -4, 65 } },
		},
	}
	for k, v in overrides or {} do
		b[k] = v
	end
	return b
end

local function practiceRun(): { [string]: any }
	return {
		version = 3,
		duration = 125,
		timeLimit = 180,
		endReason = "all_bots_done",
		targets = {
			[CHEST] = { kind = "prompt" },
			[CRATE] = { kind = "prompt" },
			[SHOP] = { kind = "prompt" },
			[GUIDE] = { kind = "prompt" },
			[COIN] = { kind = "touch" },
		},
		ui = {
			["Hud.ShopButton|partly off screen"] = { name = "Hud.ShopButton", issue = "partly off screen" },
			["Hud.HelpButton|small to tap (20x20 px)"] = {
				name = "Hud.HelpButton",
				issue = "small to tap (20x20 px)",
			},
		},
		errors = {
			{ side = "server", message = "ServerScriptService.Game:190: attempt to index nil with 'Gems'" },
			{ side = "server", message = "ServerScriptService.Game:190: attempt to index nil with 'Gems'" },
		},
		bots = {
			quester(1, "goal_seeker"),
			quester(2, "explorer", {
				errors = {
					{
						side = "client",
						message = "Players.Bot2.PlayerScripts.ChatScript:116: Error calling SetCore",
					},
				},
			}),
			quester(3, "impatient", { endReason = "gave_up", path = { { 1, 0, 3, 0 }, { 40, 3, 3, 66 } } }),
			quester(4, "goal_seeker"),
		},
	}
end

return {
	["practice run: the bonus chest is never reached"] = function(t)
		t.contains(Summary.build(practiceRun()), "Never reached by any bot: " .. CHEST)
	end,

	["practice run: deaths are in the lava"] = function(t)
		-- x 2 -> square 0..16 -> 8; z 65 -> square 64..80 -> 72
		t.contains(Summary.build(practiceRun()), "Death spots (x, z): near (8, 72) x4")
	end,

	["practice run: one unique Gems error, and chat's error is hidden"] = function(t)
		local lines = Summary.build(practiceRun())
		t.contains(lines, "1 unique error:")
		t.contains(lines, "attempt to index nil with 'Gems'")
		t.notContains(lines, "ChatScript")
		t.contains(lines, "Hidden: 1 error from Roblox's own scripts")
	end,

	["practice run: both HUD buttons are flagged"] = function(t)
		local lines = Summary.build(practiceRun())
		t.contains(lines, "UI: Hud.ShopButton is partly off screen")
		t.contains(lines, "UI: Hud.HelpButton is small to tap")
	end,

	["practice run: the shop is hard to find and the guide is not"] = function(t)
		local lines = Summary.build(practiceRun())
		t.contains(
			lines,
			"Hard to find (walk much longer than a straight line): " .. SHOP .. " (1.5x, 4 bots)"
		)
		t.notContains(lines, "Guide @")
		t.notContains(lines, "Coin1 @ 22,0 (")
	end,

	["practice run: the impatient bot's quit spot and the coins are reported"] = function(t)
		local lines = Summary.build(practiceRun())
		t.contains(lines, "Gave up spots (x, z): near (8, 72) x1")
		t.contains(lines, "Stat Coins: changed for 4 of 4 bots: 4 up (+5)")
		t.notContains(lines, "No problems found")
	end,
}
