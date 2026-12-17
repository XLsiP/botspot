--!strict
-- Settings for one playtest run. Change these, rebuild the plugin, run again.

export type Config = {
	BotCount: number,
	TimeLimitSeconds: number,
	StallSeconds: number,
	Personas: { string },
}

local Config: Config = {
	-- Simulated players per run. StudioTestService allows 1 to 8.
	BotCount = 4,
	-- Hard stop for the whole run, in seconds.
	TimeLimitSeconds = 180,
	-- A bot that makes no progress for this long logs a "stall".
	StallSeconds = 20,
	-- Handed out in order, one per bot, wrapping around.
	-- goal_seeker: goes for the nearest thing that looks important.
	-- explorer: wanders and pokes at things in random order.
	-- impatient: like goal_seeker, but ignores far-off things and quits after 30 s with no progress.
	Personas = { "goal_seeker", "explorer", "impatient", "goal_seeker" },
}

return Config
