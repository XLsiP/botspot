--!strict
-- AI Playtester plugin entry point: a toolbar button that runs the bots and prints a report.

local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")

local Config = require(script.Config)
local Runner = require(script.Runner)
local Summary = require(script.Summary)

local PAYLOAD = script:WaitForChild("Payload")
local REPORTS_FOLDER = "PlaytesterReports"

-- Studio also loads plugins inside every playtest window (the test server and each bot client).
-- The plugin only belongs in the edit window: in a test window, cleanup() below would delete the
-- bot scripts the moment the test starts, and the bots would stand still until someone stops the test.
if RunService:IsRunning() then
	return
end

-- Leftovers from a run that Studio closed in the middle of.
Runner.cleanup()

local toolbar = plugin:CreateToolbar("AI Playtester")
local runButton =
	toolbar:CreateButton("Run bots", "Run bots through this game and print where new players get stuck", "")
runButton.ClickableWhenViewportHidden = true

local busy = false

-- Keeps the raw JSON in the place so it can be copied out or sent to the web report later.
local function saveReport(raw: string): ModuleScript
	local folder = ServerStorage:FindFirstChild(REPORTS_FOLDER)
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = REPORTS_FOLDER
		folder.Parent = ServerStorage
	end

	local level = "=="
	while string.find(raw, "]" .. level .. "]", 1, true) do
		level ..= "="
	end

	local module = Instance.new("ModuleScript")
	module.Name = "Report_" .. DateTime.now():FormatLocalTime("YYYY-MM-DD_HH-mm-ss", "en-us")
	module.Source = "return [" .. level .. "[" .. raw .. "]" .. level .. "]\n"
	module.Parent = folder
	return module
end

runButton.Click:Connect(function()
	runButton:SetActive(false)
	if busy then
		return
	end
	busy = true
	if Config.Mode == "multi" then
		print(
			string.format(
				"[AI Playtester] Starting %d bots in %d windows for up to %d s...",
				Config.BotCount,
				Config.BotCount,
				Config.TimeLimitSeconds
			)
		)
	else
		print(
			string.format(
				"[AI Playtester] Starting 1 bot in one Play window: %d runs (%s), up to %d s each...",
				#Config.Personas,
				table.concat(Config.Personas, ", "),
				Config.TimeLimitSeconds
			)
		)
	end

	local ok, result = pcall(Runner.run, PAYLOAD)
	busy = false

	if not ok then
		Runner.cleanup()
		warn("[AI Playtester] " .. tostring(result))
		return
	end
	if not result.ok or result.raw == nil then
		warn("[AI Playtester] " .. tostring(result.error))
		return
	end

	local saved = saveReport(result.raw)
	for _, line in Summary.build(result.report) do
		print(line)
	end
	print("[AI Playtester] Full report saved to " .. saved:GetFullName())
end)
