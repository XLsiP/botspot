-- Hand-written report tables in, summary lines out.
local Summary = require("../plugin/src/Summary")

local function bot(overrides: { [string]: any }): { [string]: any }
	local b = {
		id = 1,
		persona = "goal_seeker",
		endReason = "nothing_left_to_try",
		endedAt = 60,
		deaths = 0,
		cellsVisited = 10,
		reached = {},
		errors = {},
		events = {},
	}
	for k, v in overrides do
		b[k] = v
	end
	return b
end

return {
	["header counts bots and end reason"] = function(t)
		local lines = Summary.build({
			duration = 92.4,
			timeLimit = 180,
			endReason = "all_bots_done",
			bots = { bot({}), bot({ id = 2 }) },
		})
		t.equal(lines[1], "[AI Playtester] 2 bots, 92 s (limit 180 s), ended: all_bots_done")
	end,

	["lists targets no bot reached and targets only some reached"] = function(t)
		local lines = Summary.build({
			bots = {
				bot({ reached = { ["Guide @ -25,10"] = 5 } }),
				bot({ id = 2, reached = {} }),
			},
			targets = {
				["Guide @ -25,10"] = { kind = "prompt" },
				["Bonus Chest @ 0,80"] = { kind = "prompt" },
			},
		})
		t.contains(lines, "Never reached by any bot: Bonus Chest @ 0,80")
		t.contains(lines, "Reached by only some bots: Guide @ -25,10 (1/2)")
	end,

	["groups deaths into 16-stud squares, most first"] = function(t)
		-- x 3 and 5 -> square 0..16 -> center 8; z 64 and 66 -> square 64..80 -> center 72
		local lines = Summary.build({
			bots = {
				bot({
					events = {
						{ kind = "death", pos = { 3, -5, 64 } },
						{ kind = "death", pos = { 5, -5, 66 } },
					},
				}),
				bot({ id = 2, events = { { kind = "death", pos = { -30, 0, 0 } } } }),
			},
		})
		t.contains(lines, "Death spots (x, z): near (8, 72) x2; near (-24, 8) x1")
	end,

	["de-duplicates errors across server and bots"] = function(t)
		local lines = Summary.build({
			errors = { { message = "Gems is not a valid member" } },
			bots = { bot({ errors = { { message = "Gems is not a valid member" }, { message = "other" } } }) },
		})
		t.contains(lines, "2 unique errors:")
	end,

	["reports UI issues"] = function(t)
		local lines = Summary.build({
			bots = { bot({}) },
			ui = {
				["Hud.ShopButton|partly off screen"] = {
					name = "Hud.ShopButton",
					issue = "partly off screen",
				},
			},
		})
		t.contains(lines, "UI: Hud.ShopButton is partly off screen")
	end,

	["accepts empty objects encoded as arrays"] = function(t)
		local lines = Summary.build({ bots = { bot({ reached = {} }) }, targets = {}, ui = {}, errors = {} })
		t.contains(lines, "No problems found")
	end,

	["says no problems only when there are none"] = function(t)
		local lines =
			Summary.build({ bots = { bot({ events = { { kind = "stall", pos = { 0, 0, 0 } } } }) } })
		t.notContains(lines, "No problems found")
	end,
}
