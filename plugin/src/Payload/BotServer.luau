-- BotSpot, server side.
-- The plugin copies this source into a Script in ServerScriptService for one test and removes it after.
-- It assigns each bot a persona, records what happens, and hands the report back with EndTest.
-- It does nothing unless the test was started by the plugin.

local HttpService = game:GetService("HttpService")
local LogService = game:GetService("LogService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StudioTestService = game:GetService("StudioTestService")
local Workspace = game:GetService("Workspace")

local args = StudioTestService:GetTestArgs()
if type(args) ~= "table" or args.playtester ~= true then
	return
end

local TIME_LIMIT = tonumber(args.timeLimit) or 180
local STALL_SECONDS = tonumber(args.stallSeconds) or 20
local EXPECTED_BOTS = tonumber(args.botCount) or 1
local PERSONAS = if type(args.personas) == "table" and #args.personas > 0
	then args.personas
	else { "goal_seeker" }
-- "solo": one player plays every persona in turn, in one Play window (Studio opens no extra
-- windows). "multi": one player per persona at once, one window each.
local SOLO = args.mode == "solo"
if SOLO then
	EXPECTED_BOTS = 1
end
local PHASES = if SOLO then #PERSONAS else 1
local SPEED = math.clamp(tonumber(args.speed) or 1, 1, 4)
local GRACE_SECONDS = 5
local JOIN_WAIT_SECONDS = 180 -- never wait longer than this for every bot to join
local MAX_EVENTS_PER_BOT = 500
local MAX_ERRORS = 100
local MAX_FAR_NAMES = 100 -- per message; the client sends no more than this
local NEAR_DEATH = 20 -- studs; the closest character within this range of a death is named in the report
local NEAR_FALL = 8 -- the same for a bot in the air, when a fall is the likelier cause
local ALLOWED_KINDS = {
	targets = true,
	far = true,
	reached = true,
	unreachable = true,
	hazard = true,
	stall = true,
	heading = true,
	blocked = true,
	ui = true,
	error = true,
	note = true,
	done = true,
}

local remote = Instance.new("RemoteEvent")
remote.Name = "PlaytesterEvent"
remote.Parent = ReplicatedStorage

local started = os.clock()
local ended = false

local function now(): number
	return math.floor((os.clock() - started) * 10) / 10
end

local function round(n: number): number
	return math.floor(n * 10 + 0.5) / 10
end

-- The first `max` bytes, never ending in half a character (the report's JSON must stay valid).
local function cut(text: string, max: number): string
	local out = string.sub(text, 1, max)
	for _ = 1, 3 do
		if utf8.len(out) ~= nil then
			break
		end
		out = string.sub(out, 1, -2)
	end
	return out
end

local function vec(v: Vector3): { number }
	return { round(v.X), round(v.Y), round(v.Z) }
end

-- Shared report, version 5 (docs/report-format.md): the same core keys the web runner writes,
-- plus Roblox's own (placeId, speed, statsStart/statsEnd, path).
local report = {
	version = tonumber(args.reportVersion) or 1,
	platform = "roblox",
	game = if type(args.gameName) == "string" then args.gameName else game.Name,
	placeId = game.PlaceId,
	mode = if SOLO then "solo" else "multi",
	speed = SPEED,
	timeLimit = TIME_LIMIT * PHASES,
	stallSeconds = STALL_SECONDS,
	exploredUnit = "area",
	triesTracked = true, -- targets[name].tried counts the walks to it; older reports don't have it
	bots = {},
	targets = {},
	ui = {}, -- a list; uiSeen keeps it free of repeats
	errors = {}, -- server and client errors, one list; client ones carry the bot's id
}
local uiSeen = {}
local farOpen: { [string]: boolean } = {} -- far targets some bot found a path to
local serverErrors = 0
local clientErrors = {} -- [bot record] = errors kept, capped per bot

local bots = {} -- [Player] = bot record
local nextId = 0
local headings: { [Player]: string } = {} -- the target each bot is walking to

local function addEvent(bot, kind: string, data)
	if #bot.events >= MAX_EVENTS_PER_BOT then
		return
	end
	local event = { t = now(), kind = kind }
	if type(data) == "table" then
		for key, value in data do
			if key ~= "t" and key ~= "kind" then
				event[key] = value
			end
		end
	end
	table.insert(bot.events, event)
end

local function readStats(player: Player)
	local out = {}
	local leaderstats = player:FindFirstChild("leaderstats")
	if leaderstats then
		for _, value in leaderstats:GetChildren() do
			if value:IsA("IntValue") or value:IsA("NumberValue") then
				out[value.Name] = value.Value
			end
		end
	end
	return out
end

local function watchStats(player: Player)
	local function hookValue(value: Instance)
		if value:IsA("IntValue") or value:IsA("NumberValue") then
			value.Changed:Connect(function(newValue)
				local bot = bots[player]
				if bot and not bot.finished then
					addEvent(bot, "stat", { name = value.Name, value = newValue })
				end
			end)
		end
	end
	local function hookFolder(folder: Instance)
		for _, value in folder:GetChildren() do
			hookValue(value)
		end
		folder.ChildAdded:Connect(hookValue)
	end
	local existing = player:FindFirstChild("leaderstats")
	if existing then
		hookFolder(existing)
	end
	player.ChildAdded:Connect(function(child)
		if child.Name == "leaderstats" then
			hookFolder(child)
		end
	end)
end

type Ground = { pos: Vector3, touch: boolean, since: number }
local lastGround: { [Player]: Ground } = {} -- the last solid thing under each bot
local groundBefore: { [Player]: Ground } = {} -- the one before it, of the other sort (touch part or not)

-- What the bot is standing on, or nil when it's in the air. `reach` fits the character: tall ones stand
-- with their middle higher up.
local function groundUnder(character: Model, root: BasePart): RaycastResult?
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character }
	params.RespectCanCollide = true
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local reach = root.Size.Y / 2 + math.max(2, if humanoid then humanoid.HipHeight else 2) + 2
	return Workspace:Raycast(root.Position, Vector3.new(0, -reach, 0), params)
end

local function isTouchPart(instance: Instance): boolean
	return instance:FindFirstChildOfClass("TouchTransmitter") ~= nil
end

local function trackGround(player: Player, character: Model, root: BasePart)
	local hit = groundUnder(character, root)
	if not hit then
		return
	end
	local touch = isTouchPart(hit.Instance)
	local last = lastGround[player]
	if last and last.touch == touch then
		last.pos = root.Position
		return
	end
	if last then
		groundBefore[player] = last
	end
	lastGround[player] = { pos = root.Position, touch = touch, since = os.clock() }
end

-- Where the bot last stood. Landing on a touch part and dying at once (lava) doesn't count as standing.
local function stoodAt(player: Player): Vector3?
	local last = lastGround[player]
	if last and last.touch and os.clock() - last.since < 0.5 and groundBefore[player] then
		last = groundBefore[player]
	end
	return if last then last.pos else nil
end

-- What can be seen about a death: whether the bot had ground under it, a touch part it was over, and the
-- closest living character. These are facts about the moment, not proof of the cause.
local function deathFacts(player: Player, character: Model, root: BasePart)
	local facts: { [string]: any } = { pos = vec(root.Position) }
	local under = groundUnder(character, root)
	local last = lastGround[player]
	local justLanded = last ~= nil and last.touch and os.clock() - last.since < 0.5
	-- The server sees the bot's body a moment late, so a fall often shows as "no ground here".
	if under and not justLanded then
		facts.grounded = true
	else
		facts.inAir = true
		local stood = stoodAt(player)
		facts.fellFrom = if stood then vec(stood) else nil
	end

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character }
	local below = Workspace:Raycast(root.Position, Vector3.new(0, -60, 0), params)
	if below and isTouchPart(below.Instance) then
		facts.over = cut(below.Instance.Name, 80)
	end

	local nearest, distance = nil, if facts.inAir then NEAR_FALL else NEAR_DEATH
	for _, d in Workspace:GetDescendants() do
		local model = d.Parent
		if d:IsA("Humanoid") and d.Health > 0 and model and model:IsA("Model") and model ~= character then
			local body = model:FindFirstChild("HumanoidRootPart") or model.PrimaryPart
			if body and body:IsA("BasePart") and not Players:GetPlayerFromCharacter(model) then
				local away = (body.Position - root.Position).Magnitude
				if away < distance then
					nearest, distance = model, away
				end
			end
		end
	end
	if nearest then
		facts.near = cut(nearest.Name, 80)
		facts.nearDistance = round(distance)
	end
	return facts
end

local function watchCharacter(player: Player, character: Model)
	local humanoid = character:WaitForChild("Humanoid", 10)
	if not humanoid or not humanoid:IsA("Humanoid") then
		return
	end
	lastGround[player] = nil
	groundBefore[player] = nil
	humanoid.Died:Connect(function()
		local bot = bots[player]
		if not bot or bot.finished then
			return
		end
		bot.deaths += 1
		local root = character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			-- Roblox removes a body that falls out of the world. A game can remove it too, so don't say which.
			local ground = stoodAt(player)
			addEvent(bot, "death", {
				where = "no body left",
				fellFrom = if ground then vec(ground) else nil,
				target = headings[player],
			})
			return
		end
		local ok, facts = pcall(deathFacts, player, character, root)
		if not ok then
			-- Never lose a death because the look around it failed.
			addEvent(
				bot,
				"note",
				{ message = "death not looked at: " .. string.sub(tostring(facts), 1, 200) }
			)
			facts = { pos = vec(root.Position), lookFailed = true }
		end
		facts.target = headings[player]
		addEvent(bot, "death", facts)
	end)
end

-- A fresh record for one bot run. Solo runs make one per phase for the same player.
local function newRecord(player: Player, persona: string)
	nextId += 1
	local bot = {
		id = nextId,
		persona = persona,
		deaths = 0,
		finished = false,
		endReason = nil,
		endedAt = nil,
		explored = 0,
		reached = {},
		events = {},
		path = {},
		statsStart = {},
		statsEnd = {},
	}
	bots[player] = bot
	headings[player] = nil
	table.insert(report.bots, bot)
	player:SetAttribute("PlaytesterPersona", persona)
	return bot
end

local function onPlayerAdded(player: Player)
	local persona = tostring(PERSONAS[(nextId % #PERSONAS) + 1])
	if SOLO and nextId > 0 then
		return -- solo runs have one player; ignore anyone else
	end
	local bot = newRecord(player, persona)
	player:SetAttribute("PlaytesterPhase", 1)
	player:SetAttribute("PlaytesterTimeLimit", TIME_LIMIT)
	player:SetAttribute("PlaytesterStallSeconds", STALL_SECONDS)
	player:SetAttribute("PlaytesterSpeed", SPEED)

	watchStats(player)
	if player.Character then
		task.spawn(watchCharacter, player, player.Character)
	end
	player.CharacterAdded:Connect(function(character)
		watchCharacter(player, character)
	end)
	task.delay(3, function()
		if bots[player] == bot then
			bot.statsStart = readStats(player)
		end
	end)
end

-- Solo runs: after one persona is done, respawn the player and start the next one.
local function startNextPhase(player: Player)
	local phase = (tonumber(player:GetAttribute("PlaytesterPhase")) or 1) + 1
	if not SOLO or phase > PHASES or ended then
		return
	end
	local bot = newRecord(player, tostring(PERSONAS[phase]))
	pcall(function()
		player:LoadCharacterAsync() -- back to spawn, like a new player joining
	end)
	bot.statsStart = readStats(player)
	player:SetAttribute("PlaytesterPhase", phase)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

Players.PlayerRemoving:Connect(function(player)
	local bot = bots[player]
	if bot and not bot.finished then
		bot.finished = true
		bot.endReason = "left"
		bot.endedAt = now()
		bot.statsEnd = readStats(player)
	end
end)

LogService.MessageOut:Connect(function(message, messageType)
	if messageType == Enum.MessageType.MessageError and serverErrors < MAX_ERRORS then
		serverErrors += 1
		table.insert(report.errors, { t = now(), kind = "server", message = string.sub(message, 1, 300) })
	end
end)

-- A position sent by the client, or nil when it isn't three numbers.
local function numbers(value: any): { number }?
	if type(value) ~= "table" then
		return nil
	end
	local x, y, z = value[1], value[2], value[3]
	if type(x) == "number" and type(y) == "number" and type(z) == "number" then
		return { x, y, z }
	end
	return nil
end

remote.OnServerEvent:Connect(function(player, kind, data)
	local bot = bots[player]
	if not bot or type(kind) ~= "string" or not ALLOWED_KINDS[kind] then
		return
	end
	if type(data) ~= "table" then
		data = {}
	end

	if kind == "targets" then
		for _, target in (if type(data.list) == "table" then data.list else {}) do
			if type(target) == "table" and type(target.name) == "string" then
				if not report.targets[target.name] then
					report.targets[target.name] = { kind = target.kind, pos = target.pos }
				end
			end
		end
		return
	elseif kind == "far" then
		-- "open" means a path was found or a bot tried to walk there. It outweighs every "no path".
		for i, name in (if type(data.open) == "table" then data.open else {}) do
			if type(i) ~= "number" or i > MAX_FAR_NAMES then
				break
			end
			if type(name) == "string" and report.targets[name] then
				farOpen[name] = true
				report.targets[name].far = nil
			end
		end
		-- Roblox couldn't say whether there is a path. Not walked to, and not "a longer run may get there".
		for i, name in (if type(data.skipped) == "table" then data.skipped else {}) do
			if type(i) ~= "number" or i > MAX_FAR_NAMES then
				break
			end
			if type(name) == "string" and report.targets[name] then
				report.targets[name].skipped = true
			end
		end
		for i, name in (if type(data.closed) == "table" then data.closed else {}) do
			if type(i) ~= "number" or i > MAX_FAR_NAMES then
				break
			end
			if type(name) == "string" and report.targets[name] and not farOpen[name] then
				report.targets[name].far = true
			end
		end
		return
	elseif kind == "hazard" then
		-- The bot died beside it and won't go near it again.
		if type(data.target) == "string" and report.targets[data.target] then
			report.targets[data.target].skipped = true
		end
	elseif kind == "blocked" then
		data = {
			pos = numbers(data.pos),
			target = if type(data.target) == "string" and report.targets[data.target]
				then data.target
				else nil,
			seconds = tonumber(data.seconds),
			by = if type(data.by) == "string" then cut(data.by, 120) else nil,
			byPos = numbers(data.byPos),
			lookFailed = data.lookFailed == true or nil,
		}
	elseif kind == "heading" then
		local target = if type(data.target) == "string" then report.targets[data.target] else nil
		headings[player] = if target then data.target else nil
		if target then
			target.tried = (target.tried or 0) + 1
		end
		return
	elseif kind == "ui" then
		for _, issue in (if type(data.issues) == "table" then data.issues else {}) do
			if type(issue) == "table" and type(issue.name) == "string" then
				local key = issue.name .. "|" .. tostring(issue.issue)
				if not uiSeen[key] then
					uiSeen[key] = true
					table.insert(
						report.ui,
						{ name = issue.name, issue = issue.issue, viewport = data.viewport }
					)
				end
			end
		end
		return
	elseif kind == "error" then
		if (clientErrors[bot] or 0) < MAX_ERRORS then
			clientErrors[bot] = (clientErrors[bot] or 0) + 1
			table.insert(report.errors, {
				t = now(),
				kind = "client",
				bot = bot.id,
				message = string.sub(tostring(data.message), 1, 300),
			})
		end
		return
	elseif kind == "reached" and type(data.target) == "string" then
		if bot.reached[data.target] == nil then
			bot.reached[data.target] = now()
		end
	elseif kind == "done" then
		if bot.finished then
			return
		end
		bot.finished = true
		bot.endReason = tostring(data.reason or "done")
		bot.endedAt = now()
		bot.explored = tonumber(data.cellsVisited) or 0
		bot.statsEnd = readStats(player)
		addEvent(bot, kind, data)
		task.spawn(startNextPhase, player)
		return
	end

	addEvent(bot, kind, data)
end)

-- Ten times a second, so the last solid ground before a fall is close to the edge.
task.spawn(function()
	while not ended do
		for player, bot in bots do
			local character = player.Character
			local root = character and character:FindFirstChild("HumanoidRootPart")
			if character and root and root:IsA("BasePart") and not bot.finished then
				trackGround(player, character, root)
			end
		end
		task.wait(0.1)
	end
end)

-- Position of every bot once a second, as { t, x, y, z }.
task.spawn(function()
	while not ended do
		for player, bot in bots do
			local character = player.Character
			local root = character and character:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") and not bot.finished then
				local p = vec(root.Position)
				table.insert(bot.path, { now(), p[1], p[2], p[3] })
			end
		end
		task.wait(1)
	end
end)

local function finish(reason: string)
	if ended then
		return
	end
	ended = true
	report.endReason = reason
	report.duration = now()
	for player, bot in bots do
		if not bot.finished then
			bot.finished = true
			bot.endReason = "time_limit"
			bot.endedAt = now()
			bot.statsEnd = readStats(player)
		end
	end

	local ok, json = pcall(function()
		return HttpService:JSONEncode(report)
	end)
	if not ok then
		-- Still a valid report, so the summary says it is incomplete instead of looking clean.
		json = HttpService:JSONEncode({
			version = report.version,
			platform = "roblox",
			game = report.game,
			endReason = "aborted",
			aborted = "the report could not be encoded: " .. string.sub(tostring(json), 1, 200),
			encodeError = tostring(json),
		})
	end
	StudioTestService:EndTest(json)
end

-- End when every bot is done, or when time runs out. The time limit starts once every bot has
-- joined (each test window can sit at a sign-in prompt first), or after JOIN_WAIT_SECONDS at most.
task.spawn(function()
	local clockStart: number? = nil
	while not ended do
		task.wait(1)
		local total, done = 0, 0
		for _, bot in bots do
			total += 1
			if bot.finished then
				done += 1
			end
		end
		if clockStart == nil and (total >= EXPECTED_BOTS or os.clock() - started > JOIN_WAIT_SECONDS) then
			clockStart = os.clock()
		end
		if clockStart ~= nil and os.clock() - clockStart > TIME_LIMIT * PHASES + GRACE_SECONDS then
			finish("time_limit")
		elseif total >= EXPECTED_BOTS and done == total and #report.bots >= EXPECTED_BOTS * PHASES then
			finish("all_bots_done")
		end
	end
end)
