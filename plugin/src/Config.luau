--!strict
-- Settings for one playtest run. Change these, rebuild the plugin, run again.

export type Config = {
	Mode: string,
	BotCount: number,
	TimeLimitSeconds: number,
	StallSeconds: number,
	Personas: { string },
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
	TimeLimitSeconds = 150,
	-- A bot that makes no progress for this long logs a "stall".
	StallSeconds = 20,
	-- Handed out in order, one per bot, wrapping around.
	-- goal_seeker: goes for the nearest thing that looks important.
	-- explorer: wanders and pokes at things in random order.
	-- impatient: like goal_seeker, but ignores far-off things and quits after 30 s with no progress.
	-- In "solo", each persona is played once, in this order.
	Personas = { "goal_seeker", "explorer", "impatient" },
}

return Config
