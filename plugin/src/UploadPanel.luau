--!strict
-- The "Upload report" panel: site address, upload key, game name and one button that sends the
-- newest saved report to the developer's account. Nothing is sent until they click it.
-- The key and site live in Studio's plugin settings on this computer, never in the place.

local HttpService = game:GetService("HttpService")
local ServerStorage = game:GetService("ServerStorage")

local Config = require(script.Parent.Config)
local CurrentPlace = require(script.Parent.CurrentPlace)
local SetupKey = require(script.Parent.SetupKey)
local Summary = require(script.Parent.Summary)
local Upload = require(script.Parent.Upload)

local SETTING_KEY = "UploadKey"
local SETTING_SITE = "UploadSite"
local SETTING_SETUP_KEY = "SetupKeySeen"
local MAX_BODY_BYTES = 2_000_000
local PREFIX = "[BotSpot] "

local UploadPanel = {}

local function encode(value: any): string
	return HttpService:JSONEncode(value)
end

local function decode(text: string): any
	return HttpService:JSONDecode(text)
end

local function readSetting(plugin: Plugin, name: string): string?
	local ok, value = pcall(function()
		return plugin:GetSetting(name)
	end)
	return if ok and type(value) == "string" then value else nil
end

local function writeSetting(plugin: Plugin, name: string, value: string)
	local ok, err = pcall(function()
		plugin:SetSetting(name, value)
	end)
	if not ok then
		warn(PREFIX .. "Couldn't remember the " .. name .. " for next time: " .. tostring(err))
	end
end

-- Finds the newest report the plugin saved and returns its raw JSON and the lines it printed.
local function newestReport(folderName: string): (string?, { string }?, string?)
	local folder = ServerStorage:FindFirstChild(folderName)
	local modules: { [string]: ModuleScript } = {}
	local names = {}
	if folder then
		for _, child in folder:GetChildren() do
			if child:IsA("ModuleScript") then
				modules[child.Name] = child
				table.insert(names, child.Name)
			end
		end
	end
	local newest = Upload.newestReport(names)
	if newest == nil then
		return nil, nil, "No saved report yet. Click Run bots first."
	end

	local raw = Upload.rawFromSource(modules[newest].Source)
	if raw == nil then
		return nil, nil, "Couldn't read " .. newest .. ". Was it edited? Run bots again for a fresh report."
	end
	local decoded, report = pcall(decode, raw)
	if not decoded or type(report) ~= "table" then
		return nil, nil, newest .. " isn't valid JSON any more. Run bots again for a fresh report."
	end
	local built, lines = pcall(Summary.build, report)
	if not built then
		return nil, nil, "Couldn't rebuild the summary of " .. newest .. ": " .. tostring(lines)
	end
	return raw, lines, nil
end

-- Sends the newest report. Returns whether it was stored and one line to show the developer.
local function send(folderName: string, site: string, key: string, gameName: string): (boolean, string)
	local url, siteError = Upload.endpoint(site)
	local shownSite = string.gsub(site, "^%s+", ""):gsub("%s+$", "")
	if url == nil then
		return false, siteError or "Check the site's address."
	end
	local cleanKey, keyError = Upload.checkKey(key)
	if cleanKey == nil then
		return false, keyError or "Check the upload key."
	end
	local raw, lines, reportError = newestReport(folderName)
	if raw == nil or lines == nil then
		return false, reportError or "No report to upload."
	end

	local body = Upload.body(encode, raw, gameName, lines)
	if #body > MAX_BODY_BYTES then
		return false, "This report is over 2 MB, the site's limit. Try a shorter run (fewer personas)."
	end

	local ok, response = pcall(function()
		return HttpService:RequestAsync({
			Url = url,
			Method = "POST",
			Headers = { ["Authorization"] = "Bearer " .. cleanKey, ["Content-Type"] = "application/json" },
			Body = body,
		})
	end)
	if not ok then
		return false,
			string.format(
				"Couldn't reach %s: %s. Is the site running, and did you allow it when Studio asked?",
				shownSite,
				tostring(response)
			)
	end
	return Upload.describe(response.StatusCode, response.Body, decode)
end

local function label(parent: Instance, text: string, order: number)
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Size = UDim2.new(1, 0, 0, 18)
	l.Font = Enum.Font.SourceSansSemibold
	l.TextSize = 15
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextColor3 = Color3.fromRGB(220, 220, 220)
	l.Text = text
	l.LayoutOrder = order
	l.Parent = parent
end

local function textBox(parent: Instance, value: string, placeholder: string, order: number): TextBox
	local box = Instance.new("TextBox")
	box.Size = UDim2.new(1, 0, 0, 26)
	box.BackgroundColor3 = Color3.fromRGB(37, 37, 37)
	box.BorderColor3 = Color3.fromRGB(80, 80, 80)
	box.TextColor3 = Color3.fromRGB(235, 235, 235)
	box.PlaceholderColor3 = Color3.fromRGB(130, 130, 130)
	box.Font = Enum.Font.Code
	box.TextSize = 14
	box.TextXAlignment = Enum.TextXAlignment.Left
	box.ClearTextOnFocus = false
	box.ClipsDescendants = true
	box.PlaceholderText = placeholder
	box.Text = value
	box.LayoutOrder = order
	box.Parent = parent
	return box
end

local function build(widget: DockWidgetPluginGui, plugin: Plugin, folderName: string)
	local frame = Instance.new("ScrollingFrame")
	frame.Size = UDim2.fromScale(1, 1)
	frame.CanvasSize = UDim2.fromOffset(0, 350)
	frame.BackgroundColor3 = Color3.fromRGB(46, 46, 46)
	frame.BorderSizePixel = 0
	frame.ScrollBarThickness = 6

	local padding = Instance.new("UIPadding")
	for _, side in { "PaddingTop", "PaddingBottom", "PaddingLeft", "PaddingRight" } do
		(padding :: any)[side] = UDim.new(0, 10)
	end
	padding.Parent = frame
	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, 4)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = frame

	-- A copy downloaded with a key inside sets itself up, and forgets a test address typed long ago.
	local setupKey = Upload.newSetupKey(SetupKey, readSetting(plugin, SETTING_SETUP_KEY))
	local replacedNote: string? = nil
	if setupKey then
		replacedNote = Upload.replacedKeyNote(readSetting(plugin, SETTING_KEY), setupKey)
		writeSetting(plugin, SETTING_KEY, setupKey)
		writeSetting(plugin, SETTING_SITE, Config.UploadSite)
		writeSetting(plugin, SETTING_SETUP_KEY, setupKey)
	end

	label(frame, "Site", 1)
	local site = if setupKey
		then Config.UploadSite
		else readSetting(plugin, SETTING_SITE) or Config.UploadSite
	local siteBox = textBox(frame, site, "https://...", 2)
	label(frame, "Upload key (site Settings > Upload keys)", 3)
	local keyBox = textBox(frame, setupKey or readSetting(plugin, SETTING_KEY) or "", "apt_...", 4)
	label(frame, "Game name (groups the report history)", 5)
	local quickName = CurrentPlace.quickName()
	local gameBox = textBox(frame, quickName, "My game", 6)
	-- A published place's real name takes a moment. Never replace something the developer typed.
	task.spawn(function()
		local name = CurrentPlace.name()
		if gameBox.Text == quickName then
			gameBox.Text = name
		end
	end)

	local button = Instance.new("TextButton")
	button.Size = UDim2.new(1, 0, 0, 30)
	button.BackgroundColor3 = Color3.fromRGB(0, 122, 204)
	button.TextColor3 = Color3.new(1, 1, 1)
	button.Font = Enum.Font.SourceSansBold
	button.TextSize = 16
	button.Text = "Upload last report"
	button.LayoutOrder = 7
	button.Parent = frame

	local status = Instance.new("TextLabel")
	status.BackgroundTransparency = 1
	status.Size = UDim2.new(1, 0, 0, 110)
	status.Font = Enum.Font.SourceSans
	status.TextSize = 14
	status.TextWrapped = true
	status.TextXAlignment = Enum.TextXAlignment.Left
	status.TextYAlignment = Enum.TextYAlignment.Top
	status.TextColor3 = Color3.fromRGB(200, 200, 200)
	status.Text = replacedNote
		or "Sends the newest report in ServerStorage.PlaytesterReports to your account."
	if replacedNote then
		warn(PREFIX .. replacedNote)
	end
	status.LayoutOrder = 8
	status.Parent = frame

	local busy = false
	button.Activated:Connect(function()
		if busy then
			return
		end
		busy = true
		button.Text = "Uploading..."
		writeSetting(plugin, SETTING_SITE, siteBox.Text)
		local key = string.gsub(keyBox.Text, "%s", "")
		writeSetting(plugin, SETTING_KEY, key)

		local ok, sent, reply = pcall(send, folderName, siteBox.Text, key, gameBox.Text)
		local stored = ok and sent == true
		local message = if ok then tostring(reply) else "Upload failed: " .. tostring(sent)
		busy = false
		button.Text = "Upload last report"
		status.Text = message
		if stored then
			print(PREFIX .. message)
		else
			warn(PREFIX .. message)
		end
	end)

	frame.Parent = widget
end

-- Creates the panel the first time it's needed. Yields (CreateDockWidgetPluginGuiAsync).
function UploadPanel.create(plugin: Plugin, folderName: string): DockWidgetPluginGui
	local info = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Float, false, false, 340, 330, 280, 260)
	local widget = plugin:CreateDockWidgetPluginGuiAsync("AIPlaytesterUpload", info)
	widget.Title = "Upload report"
	build(widget, plugin, folderName)
	return widget
end

return UploadPanel
