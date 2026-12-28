--!strict
-- Puts the bot scripts into the place, runs one multiplayer test, takes them out again.
-- The developer's place must look exactly the same after a run as before it.

local HttpService = game:GetService("HttpService")
local ServerScriptService = game:GetService("ServerScriptService")
local StarterPlayer = game:GetService("StarterPlayer")
local StudioTestService = game:GetService("StudioTestService")

local Config = require(script.Parent.Config)
local CurrentPlace = require(script.Parent.CurrentPlace)

local SERVER_NAME = "__PlaytesterServer"
local CLIENT_NAME = "__PlaytesterBot"
local REPORT_VERSION = 5

export type RunResult = {
	ok: boolean,
	report: any?,
	raw: string?,
	error: string?,
}

local Runner = {}

local function removeNamed(parent: Instance, name: string)
	local existing = parent:FindFirstChild(name)
	while existing do
		existing:Destroy()
		existing = parent:FindFirstChild(name)
	end
end

local function starterPlayerScripts(): Instance
	return StarterPlayer:WaitForChild("StarterPlayerScripts")
end

-- Also called when the plugin loads, in case Studio closed in the middle of a run.
function Runner.cleanup()
	removeNamed(ServerScriptService, SERVER_NAME)
	removeNamed(starterPlayerScripts(), CLIENT_NAME)
end

local function sourceOf(payload: Instance, name: string): string
	local module = payload:FindFirstChild(name)
	assert(module and module:IsA("ModuleScript"), "Payload is missing " .. name)
	return module.Source
end

local function insertPayload(payload: Instance)
	Runner.cleanup()

	local server = Instance.new("Script")
	server.Name = SERVER_NAME
	server.Source = sourceOf(payload, "BotServer")
	server.Parent = ServerScriptService

	local client = Instance.new("LocalScript")
	client.Name = CLIENT_NAME
	client.Source = sourceOf(payload, "BotClient")
	client.Parent = starterPlayerScripts()
end

function Runner.run(payload: Instance): RunResult
	-- Read here, in the edit window: once the test runs, Roblox calls every game "Game".
	local gameName = CurrentPlace.name()
	if not StudioTestService.EditModeActive then
		return { ok = false, error = "A playtest is already running. Stop it, then try again." }
	end

	insertPayload(payload)

	local solo = Config.Mode ~= "multi"
	local args = {
		playtester = true,
		gameName = gameName,
		mode = if solo then "solo" else "multi",
		reportVersion = REPORT_VERSION,
		botCount = Config.BotCount,
		timeLimit = Config.TimeLimitSeconds,
		stallSeconds = Config.StallSeconds,
		speed = Config.TravelSpeed,
		personas = Config.Personas,
	}

	local ok, result = pcall(function()
		if solo then
			-- One Play window, the same one Studio's own Play button uses.
			return StudioTestService:ExecutePlayModeAsync(args)
		end
		return StudioTestService:ExecuteMultiplayerTestAsync(Config.BotCount, args)
	end)

	-- Always clean up, whether the test worked or not.
	Runner.cleanup()

	if not ok then
		return { ok = false, error = "The test failed to run: " .. tostring(result) }
	end
	if typeof(result) ~= "string" then
		return { ok = false, error = "The test ended without a report. Was it stopped by hand?" }
	end

	local decoded, data = pcall(function()
		return HttpService:JSONDecode(result)
	end)
	if not decoded then
		return { ok = false, error = "The report was not valid JSON: " .. tostring(data) }
	end

	return { ok = true, report = data, raw = result }
end

return Runner
