--!strict
-- Settings for one playtest run. Change these, rebuild the plugin, run again.

export type Config = {
	Mode: string,
	BotCount: number,
	TimeLimitSeconds: number,
	TravelSpeed: number,
	StallSeconds: number,
	Personas: { string },
	UploadSite: string,
}

local Config: Config = {
	-- "solo": one bot plays each persona below in turn, inside Studio's normal Play window. No extra
	--   windows open, so the computer stays fast. A run takes at most TimeLimitSeconds x personas.
	-- "multi": BotCount bots at the same time, personas handed out in order, one window each (heavier,
	--   but the bots share the world at once, like a real server).
	Mode = "solo",
	-- Simulated players in a "multi" run. StudioTestService allows 1 to 8. Ignored in "solo".
	BotCount = 4,
	-- Hard stop for each bot (each persona in "solo"), in seconds.
	TimeLimitSeconds = 90,
	-- Bots walk this many times faster on flat, path-found ground (1 to 4; 1 = normal). Jumps, drops,
	-- climbs and straight-line walks always use the game's own speed, so gaps are judged fairly.
	-- Stall and give-up timers shrink by the same factor.
	TravelSpeed = 2,
	-- A bot that makes no progress for this long logs a "stall".
	StallSeconds = 20,
	-- Handed out in order, one per bot, wrapping around.
	-- goal_seeker: goes for the nearest thing that looks important.
	-- explorer: wanders and pokes at things in random order.
	-- impatient: like goal_seeker, but ignores far-off things and quits after 30 s with no progress.
	-- In "solo", each persona is played once, in this order.
	Personas = { "goal_seeker", "explorer", "impatient" },
	-- Where "Upload report" sends reports, until the developer types another address in its panel.
	-- localhost:3000 is `npm run dev` or `npm run mock-upload` in site/. Change it to the live site's
	-- address once it's deployed (open question in docs/ships/016).
	UploadSite = "http://localhost:3000",
}

return Config
