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
		t.equal(lines[1], "[BotSpot] 2 bots, 92 s (limit 180 s), ended: all_bots_done")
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

	["counts an error once when only the player name differs"] = function(t)
		local lines = Summary.build({
			errors = {
				{ message = 'Gems is not a valid member of Folder "Players.Player1.leaderstats"' },
				{ message = 'Gems is not a valid member of Folder "Players.Player3.leaderstats"' },
			},
			bots = { bot({ errors = { { message = "Players.Player2.PlayerScripts.Hud:4: boom" } } }) },
		})
		t.contains(lines, "2 unique errors:")
		t.contains(lines, 'Gems is not a valid member of Folder "Players.<player>.leaderstats"')
	end,

	["hides errors from Roblox's own default scripts and says how many"] = function(t)
		local lines = Summary.build({
			errors = {
				{ message = "ServerScriptService.ChatServiceRunner.ChatService:200: oops" },
				{ message = 'Gems is not a valid member of Folder "Players.Player1.leaderstats"' },
			},
			bots = {
				bot({
					errors = {
						{
							message = "Players.Player4.PlayerScripts.ChatScript:116: Error calling SetCore CoreGuiChatConnections",
						},
						{ message = "Players.Player4.PlayerScripts.PlayerModule.CameraModule:10: x" },
					},
				}),
			},
		})
		t.contains(lines, "1 unique error:")
		t.notContains(lines, "ChatScript")
		t.contains(lines, "Hidden: 3 errors from Roblox's own scripts (chat, camera, controls)")
	end,

	["does not hide a developer script that only has a similar name"] = function(t)
		local lines = Summary.build({
			errors = { { message = "ServerScriptService.MyChatScriptHelper:3: bug" } },
		})
		t.contains(lines, "1 unique error:")
		t.notContains(lines, "Hidden:")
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

	["flags targets whose walking path is much longer than a straight line"] = function(t)
		-- Shop: (1.6 + 1.4) / 2 = 1.5x -> flagged. Guide: 1.1x -> not flagged.
		local function reached(target: string, detour: number)
			return { kind = "reached", target = target, detour = detour }
		end
		local lines = Summary.build({
			bots = {
				bot({ events = { reached("Shop @ 35,-33", 1.6), reached("Guide @ -25,10", 1.1) } }),
				bot({ id = 2, events = { reached("Shop @ 35,-33", 1.4) } }),
			},
		})
		t.contains(
			lines,
			"Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 2 bots)"
		)
		t.notContains(lines, "Guide @ -25,10 (")
	end,

	["ignores reached events without a detour"] = function(t)
		local lines = Summary.build({
			bots = { bot({ events = { { kind = "reached", target = "Coin1 @ 6,20" } } }) },
		})
		t.notContains(lines, "Hard to find")
	end,

	["an old report whose JSON could not be encoded never reads clean"] = function(t)
		local lines = Summary.build({ version = 4, encodeError = "cannot encode" })
		t.contains(lines, "Run stopped early: the report could not be encoded: cannot encode")
		t.notContains(lines, "No problems found")
	end,

	["hidden Roblox-script errors still stop a clean verdict"] = function(t)
		local lines = Summary.build({
			bots = { bot({}) },
			errors = { { message = "Players.P1.PlayerScripts.PlayerModule.CameraModule:12: x" } },
		})
		t.contains(lines, "Hidden: 1 error")
		t.notContains(lines, "No problems found")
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

	["groups where bots gave up by their last path point"] = function(t)
		-- last points x 3 and 5 -> center 8; z 64 and 66 -> center 72. The first path point is ignored.
		local lines = Summary.build({
			bots = {
				bot({ endReason = "gave_up", path = { { 1, 100, 0, 100 }, { 30, 3, 0, 64 } } }),
				bot({ id = 2, endReason = "gave_up", path = { { 34, 5, 0, 66 } } }),
				bot({ id = 3, endReason = "nothing_left_to_try", path = { { 50, 200, 0, 200 } } }),
			},
		})
		t.contains(lines, "Gave up spots (x, z): near (8, 72) x2")
		t.notContains(lines, "(200")
	end,

	["counts a bot that gave up with no path as spot unknown"] = function(t)
		local lines = Summary.build({ bots = { bot({ endReason = "gave_up", path = {} }) } })
		t.contains(lines, "Gave up spots (x, z): spot unknown x1")
	end,

	["prints no gave-up line when no bot gave up"] = function(t)
		local lines = Summary.build({ bots = { bot({ path = { { 1, 0, 0, 0 } } }) } })
		t.notContains(lines, "Gave up spots")
	end,

	["says how many bots' stats changed, with the signed range"] = function(t)
		local lines = Summary.build({
			bots = {
				bot({ statsStart = { Coins = 0 }, statsEnd = { Coins = 5 } }),
				bot({ id = 2, statsStart = { Coins = 0 }, statsEnd = { Coins = 15 } }),
				bot({ id = 3, statsStart = { Coins = 10 }, statsEnd = { Coins = 8 } }),
				bot({ id = 4, statsStart = { Coins = 0 }, statsEnd = { Coins = 0 } }),
			},
		})
		t.contains(lines, "Stat Coins: changed for 3 of 4 bots: 2 up (+5 to +15), 1 down (-2)")
	end,

	["says when no bot's stat changed"] = function(t)
		local lines = Summary.build({
			bots = {
				bot({ statsStart = { Coins = 0, Level = 1 }, statsEnd = { Coins = 0, Level = 1 } }),
			},
		})
		t.contains(lines, "Stat Coins: no bot's value changed")
		t.contains(lines, "Stat Level: no bot's value changed")
	end,

	["leaves out bots with no stat reading and says how many"] = function(t)
		local lines = Summary.build({
			bots = {
				bot({ statsStart = { Coins = 0 }, statsEnd = { Coins = 5 } }),
				bot({ id = 2, statsStart = {}, statsEnd = { Coins = 5 } }),
			},
		})
		t.contains(lines, "Stat Coins: changed for 1 of 1 bot: 1 up (+5) (1 bot had no reading)")
	end,

	["stat lines alone are not problems"] = function(t)
		local lines = Summary.build({
			bots = { bot({ statsStart = { Coins = 0 }, statsEnd = { Coins = 5 } }) },
		})
		t.contains(lines, "Stat Coins:")
		t.contains(lines, "No problems found")
	end,

	["counts spots beyond the top 3 instead of dropping them"] = function(t)
		local quitter = function(id: number, x: number): { [string]: any }
			return bot({ id = id, endReason = "gave_up", path = { { 1, x, 0, 0 } } })
		end
		local lines = Summary.build({
			bots = {
				quitter(1, 0),
				quitter(2, 0),
				quitter(3, 20),
				quitter(4, 40),
				quitter(5, 60),
				quitter(6, 80),
			},
		})
		t.contains(
			lines,
			"Gave up spots (x, z): near (8, 8) x2; near (24, 8) x1; near (40, 8) x1; 2 more elsewhere"
		)
	end,

	["solo runs say one bot played each persona in turn"] = function(t)
		local lines = Summary.build({
			mode = "solo",
			duration = 200,
			timeLimit = 450,
			endReason = "all_bots_done",
			bots = {
				bot({ id = 1 }),
				bot({ id = 2, persona = "explorer" }),
				bot({ id = 3, persona = "impatient" }),
			},
		})
		t.equal(lines[1], "[BotSpot] 1 bot, 3 runs (one window), 200 s (limit 450 s), ended: all_bots_done")
		t.contains(lines, "  Run 2 (explorer):")
	end,

	["solo runs count targets by run, not by bot"] = function(t)
		local lines = Summary.build({
			mode = "solo",
			bots = { bot({ reached = { ["Guide @ -25,10"] = 5 } }), bot({ id = 2 }) },
			targets = { ["Guide @ -25,10"] = { kind = "prompt" } },
		})
		t.contains(lines, "Reached in only some runs: Guide @ -25,10 (1/2)")
	end,

	["solo stat lines say the runs share one player"] = function(t)
		local lines = Summary.build({
			mode = "solo",
			bots = {
				bot({ statsStart = { Coins = 0 }, statsEnd = { Coins = 3 } }),
				bot({ id = 2, statsStart = { Coins = 3 }, statsEnd = { Coins = 3 } }),
			},
		})
		t.contains(lines, "Stat Coins: changed for 1 of 2 runs: 1 up (+3) (runs share one player")
	end,

	["a crowd of same-named characters is one entry, reached when any of them is"] = function(t)
		local targets: { [string]: any } = { ["Guide @ 1,1"] = { kind = "npc" } }
		for i = 1, 4 do
			targets["Wolf @ " .. i .. ",0"] = { kind = "npc" }
			targets["Bear @ " .. i .. ",-9"] = { kind = "npc" }
		end
		local lines = Summary.build({
			platform = "roblox",
			bots = { bot({ reached = { ["Wolf @ 2,0"] = 3, ["Wolf @ 3,0"] = 4 } }), bot({ id = 2 }) },
			targets = targets,
		})
		t.contains(lines, "Never reached by any bot: Bear (several); Guide @ 1,1")
		t.contains(lines, "Reached by only some bots: Wolf (several) (1/2)")
		t.notContains(lines, "Wolf @")
	end,

	["fewer than four same-named characters, and any number of prompts, stay separate"] = function(t)
		local targets: { [string]: any } = {}
		for i = 1, 3 do
			targets["Guard @ " .. i .. ",0"] = { kind = "npc" }
		end
		for i = 1, 5 do
			targets["Crate @ " .. i .. ",0"] = { kind = "prompt" }
		end
		local lines = Summary.build({ platform = "roblox", bots = { bot({}) }, targets = targets })
		t.contains(lines, "Crate @ 5,0; Guard @ 1,0; Guard @ 2,0; Guard @ 3,0")
		t.notContains(lines, "(several)")
	end,

	["far targets with no path are listed apart and are not a problem"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			bots = { bot({}) },
			targets = { ["Far Shop @ 4000,0"] = { kind = "prompt", far = true } },
		})
		t.notContains(lines, "Never reached")
		t.contains(lines, "Far away, no walking path found")
		t.contains(lines, "Far Shop @ 4000,0")
		t.contains(lines, "No problems found, apart from the far-away places above.")
	end,

	["the far part of a crowd is listed apart, and a reached far target is not listed"] = function(t)
		local targets: { [string]: any } = { ["Dock @ 900,0"] = { kind = "prompt", far = true } }
		for i = 1, 4 do
			targets["Wolf @ " .. i .. ",0"] = { kind = "npc", far = i > 1 }
		end
		local lines = Summary.build({
			platform = "roblox",
			bots = { bot({ reached = { ["Dock @ 900,0"] = 9 } }) },
			targets = targets,
		})
		t.contains(lines, "Never reached by any bot: Wolf (several)")
		t.contains(lines, "check the way there): Wolf (several)")
		t.notContains(lines, "Dock")
	end,

	["names five far targets, then counts the rest"] = function(t)
		local targets: { [string]: any } = {}
		for i = 1, 7 do
			targets["Shop" .. i .. " @ 4000,0"] = { kind = "prompt", far = true }
		end
		local lines = Summary.build({ platform = "roblox", bots = { bot({}) }, targets = targets })
		t.contains(lines, "Shop5 @ 4000,0; and 2 more")
		t.notContains(lines, "Shop6")
	end,

	["reaching one of a crowd never hides the part that is far away"] = function(t)
		local targets: { [string]: any } = {}
		for i = 1, 5 do
			targets["Rig @ " .. i .. ",0"] = { kind = "npc", far = i > 1 }
		end
		local lines = Summary.build({
			platform = "roblox",
			bots = { bot({ reached = { ["Rig @ 1,0"] = 2 } }) },
			targets = targets,
		})
		t.contains(lines, "check the way there): Rig (several)")
		t.notContains(lines, "Never reached")
	end,

	["says what was around a bot when it died, without naming a killer"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			mode = "solo",
			triesTracked = true,
			bots = {
				bot({
					events = {
						{
							kind = "death",
							t = 12,
							pos = { 0.4, 3, 67 },
							inAir = true,
							fellFrom = { 0, 3, 59 },
							over = "Lava",
							target = "Bonus Chest @ 0,89",
						},
						{ kind = "death", t = 40, pos = { 8, 3, 8 }, near = "Wolf", nearDistance = 4.2 },
						{ kind = "death", t = 50, where = "no body left", fellFrom = { -60, 3, 0 } },
						{ kind = "death", t = 55, pos = { 30, 3, 30 }, grounded = true },
					},
				}),
			},
		})
		t.contains(lines, "  How bots died:")
		t.contains(
			lines,
			"    (0, 67), run 1 (goal_seeker) at 12 s: in the air, last solid ground at (0, 59), over Lava, on the way to Bonus Chest @ 0,89"
		)
		t.contains(lines, "    (8, 8), run 1 (goal_seeker) at 40 s: Wolf close by (4 studs)")
		t.contains(
			lines,
			"    run 1 (goal_seeker) at 50 s: no body left (fell out of the world, or the game removed it), last solid ground at (-60, 0)"
		)
		t.contains(
			lines,
			"(30, 30), run 1 (goal_seeker) at 55 s: standing on the ground, no character close by"
		)
	end,

	["a look that failed never reads as a clean one"] = function(t)
		local failed = { kind = "blocked", pos = { 5, 3, 5 }, seconds = 4, lookFailed = true }
		local lines = Summary.build({
			platform = "roblox",
			triesTracked = true,
			bots = {
				bot({
					events = {
						{ kind = "death", t = 9, pos = { 1, 2, 3 }, lookFailed = true },
						failed,
						failed,
					},
				}),
			},
		})
		t.contains(lines, "at 9 s: couldn't look at what was around it")
		t.contains(lines, "(5, 5), couldn't see what was in front: 2 blocked walks")
		t.notContains(lines, "nothing solid")
		t.notContains(lines, "no character close by")
	end,

	["things a bot gave up on are never listed as not tried"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			triesTracked = true,
			bots = { bot({}) },
			targets = { ["Spike @ 2,2"] = { kind = "touch", skipped = true } },
		})
		t.contains(lines, "Never reached by any bot: Spike @ 2,2")
		t.notContains(lines, "Not tried")
	end,

	["an older report without death details prints no details"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			bots = { bot({ events = { { kind = "death", pos = { 1, 2, 3 } } } }) },
		})
		t.notContains(lines, "How bots died")
	end,

	["names what blocked bots, once walks fail twice in one place"] = function(t)
		local function blocked(x: number, target: string): any
			return {
				kind = "blocked",
				pos = { x, 3, -32 },
				seconds = 4.1,
				by = "Odalys Wren",
				byPos = { 0, 3, -34 },
				target = target,
			}
		end
		local lines = Summary.build({
			platform = "roblox",
			mode = "solo",
			bots = {
				bot({ events = { blocked(-0.7, "Slagback @ 1,1"), blocked(1, "Coal @ 2,2") } }),
				bot({ id = 2, events = { blocked(60, "Slagback @ 1,1") } }),
			},
		})
		t.contains(lines, "  What blocked bots:")
		t.contains(
			lines,
			"    (-1, -32), against Odalys Wren at (0, -34): 2 blocked walks, 8 s, on the way to Slagback @ 1,1 and 1 more (run 1 (goal_seeker))"
		)
		t.notContains(lines, "(60, -32)")
	end,

	["one blocked walk counts when the bot also stalled there"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			bots = {
				bot({
					events = {
						{ kind = "blocked", pos = { 5, 3, 5 }, seconds = 4 },
						{ kind = "stall", pos = { 6, 3, 5 }, idleSeconds = 13 },
					},
				}),
			},
		})
		t.contains(lines, "(5, 5), nothing solid seen in front: 1 blocked walk, 4 s (bot 1 (goal_seeker))")
	end,

	["things nobody set off for are apart from things nobody could reach"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			triesTracked = true,
			bots = { bot({}) },
			targets = {
				["Chest @ 1,1"] = { kind = "prompt", tried = 2 },
				["Boss @ 2,2"] = { kind = "npc" },
			},
		})
		t.contains(lines, "Never reached by any bot: Chest @ 1,1")
		t.contains(lines, "Not tried, so not tested (a longer run may get to them): Boss @ 2,2")
	end,

	["untried things alone are no problem, but the run isn't called clean"] = function(t)
		local lines = Summary.build({
			platform = "roblox",
			triesTracked = true,
			bots = { bot({}) },
			targets = { ["Boss @ 2,2"] = { kind = "npc" } },
		})
		t.notContains(lines, "Never reached")
		t.contains(lines, "No problems found, but nobody tried the places listed above.")
		t.contains(lines, "Not tested: fighting, buying")
	end,
}
