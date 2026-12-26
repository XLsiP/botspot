-- BotSpot, one bot player.
-- The plugin copies this source into a LocalScript in StarterPlayerScripts for one test and removes it after.
-- The bot plays with the same tools a new player has: walking, jumping, and holding prompts.
-- It never uses exploit-style APIs and never touches the game's own scripts or data.

local Players = game:GetService("Players")
local PathfindingService = game:GetService("PathfindingService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ScriptContext = game:GetService("ScriptContext")
local Workspace = game:GetService("Workspace")

local player = Players.LocalPlayer
local remote = ReplicatedStorage:WaitForChild("PlaytesterEvent", 20)
if not remote then
	return -- not a playtester run
end

local persona = player:GetAttribute("PlaytesterPersona")
local waited = 0
while persona == nil and waited < 10 do
	task.wait(0.25)
	waited += 0.25
	persona = player:GetAttribute("PlaytesterPersona")
end
if persona == nil then
	return
end

local TIME_LIMIT = player:GetAttribute("PlaytesterTimeLimit") or 180
local STALL_SECONDS = player:GetAttribute("PlaytesterStallSeconds") or 20
local GIVE_UP_SECONDS = if persona == "impatient" then 30 else 60
-- Fast travel: the bot walks SPEED times faster on flat, path-found ground, and at the game's own
-- speed for every jump, drop, climb and straight-line walk (no path), so gaps and ledges are judged
-- exactly as a real player meets them. Idle timers shrink by the same factor, since the bot covers
-- the same ground in less time.
local SPEED = math.clamp(tonumber(player:GetAttribute("PlaytesterSpeed")) or 1, 1, 4)
STALL_SECONDS /= SPEED
GIVE_UP_SECONDS /= SPEED
local NEXT_PHASE_WAIT = 20 -- seconds to wait for the server to hand out the next persona (solo runs)
-- An explorer with no targets left ends this many seconds after it last reached one. Wandering into
-- new areas doesn't extend it: those are progress for stalls, not something left to try.
local EXPLORER_DONE_SECONDS = 10
local IMPATIENT_RANGE = 120 -- studs; impatient bots ignore anything farther
local CELL = 8 -- studs; one "area" for exploration tracking
local REACH_DISTANCE = 10
local ARRIVE_DISTANCE = 6 -- studs; close enough to stop walking (prompts work from 10)
local MIN_DETOUR_DISTANCE = 15 -- studs; closer targets don't get a detour ratio
local APPROACH_RADIUS = 5 -- studs; spots beside a target to try when the target itself is inside a part
local HAZARD_RADIUS = 12
local MAX_FAILURES = 2
-- Targets farther than this from spawn are only walked to once a walking path to them is found. Without
-- one they are usually a later area (another island or world), so the bot doesn't run at them off an edge.
local FAR_DISTANCE = 500 -- studs
local PATH_LIMIT = 3000 -- studs; Roblox finds no path to anything farther in a straight line
local FAR_BATCH = 100 -- far targets per message
local FAR_CHECK_SECONDS = 20 -- how long a run waits for the first look at far targets before ending without them

local rng = Random.new()
local started = os.clock()
local lastProgress = os.clock()
local stallReported = false
local running = true
local lastReached = os.clock()

local visitedCells: { [string]: boolean } = {}
local cellsVisited = 0
local reached: { [string]: boolean } = {}
local failures: { [string]: number } = {}
local hazards: { [string]: boolean } = {}
local sentTargets: { [string]: boolean } = {}
local knownTargets = {}
-- The key each target got when first seen. An enemy that walks around stays one target. Not a weak
-- table: Roblox drops weak Instance keys while the instance still exists (seen in Studio, 2026-12-24).
local keyOf: { [Instance]: string } = {}
local farAccess: { [string]: string } = {} -- "open" (a path was found) or "closed" (none); nil = not checked
local farPending = false -- true until the first look at far targets is done
local farDeadline = 0 -- the run stops waiting for that look at this time
local phaseId = 0

local function send(kind: string, data)
	remote:FireServer(kind, data or {})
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

local function arr(v: Vector3): { number }
	return { round(v.X), round(v.Y), round(v.Z) }
end

local function progress()
	lastProgress = os.clock()
	stallReported = false
end

ScriptContext.Error:Connect(function(message, trace)
	send("error", { message = string.sub(message, 1, 300), trace = string.sub(trace or "", 1, 300) })
end)

local function getCharacter(): (Humanoid?, BasePart?)
	local character = player.Character
	if not character then
		return nil, nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart")
	if not humanoid or humanoid.Health <= 0 or not root or not root:IsA("BasePart") then
		return nil, nil
	end
	return humanoid, root
end

-- Collecting currency counts as progress.
task.spawn(function()
	local leaderstats = player:WaitForChild("leaderstats", 15)
	if not leaderstats then
		return
	end
	local function hook(value: Instance)
		if value:IsA("ValueBase") then
			(value :: any).Changed:Connect(progress)
		end
	end
	for _, value in leaderstats:GetChildren() do
		hook(value)
	end
	leaderstats.ChildAdded:Connect(hook)
end)

-- Reaching a part of the map not visited before counts as progress.
local alive = true -- false once the last phase is done
task.spawn(function()
	while alive do
		local _, root = getCharacter()
		if root and running then
			local key = math.floor(root.Position.X / CELL) .. "," .. math.floor(root.Position.Z / CELL)
			if not visitedCells[key] then
				visitedCells[key] = true
				cellsVisited += 1
				progress()
			end
		end
		task.wait(0.5)
	end
end)

-- A death marks nearby touch parts as hazards so the bot stops walking into them.
local function onCharacter(character: Model)
	local humanoid = character:WaitForChild("Humanoid", 10)
	if not humanoid or not humanoid:IsA("Humanoid") then
		return
	end
	humanoid.Died:Connect(function()
		local root = character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			return
		end
		for _, target in knownTargets do
			if target.kind == "touch" and not hazards[target.key] then
				if (target.position - root.Position).Magnitude < HAZARD_RADIUS then
					hazards[target.key] = true
					send("hazard", { target = target.key, pos = arr(target.position) })
				end
			end
		end
	end)
end
if player.Character then
	task.spawn(onCharacter, player.Character)
end
player.CharacterAdded:Connect(onCharacter)

local function belongsToPlayer(instance: Instance): boolean
	local model = instance:FindFirstAncestorOfClass("Model")
	while model do
		if Players:GetPlayerFromCharacter(model) then
			return true
		end
		model = model:FindFirstAncestorOfClass("Model")
	end
	return false
end

local function partOf(instance: Instance): BasePart?
	local parent = instance.Parent
	if parent and parent:IsA("Attachment") then
		parent = parent.Parent
	end
	if parent and parent:IsA("BasePart") then
		return parent
	end
	if parent and parent:IsA("Model") then
		return parent.PrimaryPart or parent:FindFirstChildWhichIsA("BasePart", true)
	end
	return nil
end

-- Things a new player would walk up to: prompts, NPCs, and small touch parts like coins.
local function scanTargets()
	local list = {}
	for _, d in Workspace:GetDescendants() do
		local kind, part, label, prompt
		if d:IsA("ProximityPrompt") then
			if d.Enabled then
				kind = "prompt"
				prompt = d
				part = partOf(d)
				label = if d.ObjectText ~= ""
					then d.ObjectText
					elseif d.ActionText ~= "" then d.ActionText
					else (if part then part.Name else d.Name)
			end
		elseif d:IsA("Humanoid") then
			local model = d.Parent
			if
				model
				and model:IsA("Model")
				and d.Health > 0
				and not Players:GetPlayerFromCharacter(model)
			then
				kind = "npc"
				local root = model:FindFirstChild("HumanoidRootPart")
				part = if root and root:IsA("BasePart") then root else model.PrimaryPart
				label = model.Name
			end
		elseif d:IsA("TouchTransmitter") then
			local parent = d.Parent
			if parent and parent:IsA("BasePart") and parent.Size.Magnitude < 40 then
				kind = "touch"
				part = parent
				label = parent.Name
			end
		end
		if kind and part and not belongsToPlayer(part) then
			local p = part.Position
			local key = keyOf[d]
			if not key then
				key = string.format("%s @ %d,%d", label, math.floor(p.X), math.floor(p.Z))
				keyOf[d] = key
			end
			table.insert(list, {
				key = key,
				kind = kind,
				part = part,
				position = p,
				prompt = prompt,
			})
		end
	end
	return list
end

local spawnPosition: Vector3? = nil

local function farFromSpawn(target): boolean
	return spawnPosition ~= nil and (target.position - spawnPosition).Magnitude > FAR_DISTANCE
end

local function chooseTarget(targets, root: BasePart)
	local best, bestScore = nil, math.huge
	for _, target in targets do
		if reached[target.key] or hazards[target.key] or (failures[target.key] or 0) >= MAX_FAILURES then
			continue
		end
		local distance = (target.position - root.Position).Magnitude
		if distance > FAR_DISTANCE and farFromSpawn(target) and farAccess[target.key] ~= "open" then
			continue
		end
		if persona == "impatient" and distance > IMPATIENT_RANGE then
			continue
		end
		local score = distance
		if target.kind == "touch" then
			score += 40 -- prompts and NPCs look more important than loose parts
		end
		if persona == "explorer" then
			score = rng:NextNumber(0, 200)
		end
		if score < bestScore then
			best, bestScore = target, score
		end
	end
	return best
end

local function waitMoveFinished(humanoid: Humanoid, timeout: number): boolean
	local finished, result = false, false
	local connection = humanoid.MoveToFinished:Connect(function(reachedGoal)
		finished = true
		result = reachedGoal
	end)
	local t0 = os.clock()
	while not finished and os.clock() - t0 < timeout and running do
		task.wait(0.1)
	end
	connection:Disconnect()
	return result
end

local function closeTo(goal: Vector3, distance: number): boolean
	local _, root = getCharacter()
	return root ~= nil and (root.Position - goal).Magnitude < distance
end

-- A path to the goal itself, or failing that to a spot beside it. Pathfinding has no path to a
-- point inside a solid part (an NPC's body, a shop counter), but a player just walks up next to it.
-- The second value is true when Roblox failed to answer, which is not the same as "no path".
local function computePath(from: Vector3, goal: Vector3): (Path?, boolean)
	local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true })
	local goals = { goal }
	for i = 0, 7 do
		local angle = i * math.pi / 4
		table.insert(
			goals,
			goal + Vector3.new(math.cos(angle) * APPROACH_RADIUS, 0, math.sin(angle) * APPROACH_RADIUS)
		)
	end
	local failed = false
	for _, candidate in goals do
		local computed = pcall(function()
			path:ComputeAsync(from, candidate)
		end)
		if computed and path.Status == Enum.PathStatus.Success then
			return path, false
		end
		failed = failed or not computed
	end
	return nil, failed
end

-- How many times longer the walking path is than a straight line, on flat ground. nil when the
-- goal is too close for the ratio to mean anything.
local function detourOf(from: Vector3, goal: Vector3, waypoints: { PathWaypoint }): number?
	local straight = Vector3.new(goal.X - from.X, 0, goal.Z - from.Z).Magnitude
	if straight < MIN_DETOUR_DISTANCE then
		return nil
	end
	local length, last = 0, from
	for _, waypoint in waypoints do
		length += Vector3.new(waypoint.Position.X - last.X, 0, waypoint.Position.Z - last.Z).Magnitude
		last = waypoint.Position
	end
	return round(length / straight)
end

-- How hard a target is to get to for a new player: the walking path from where the bot first
-- spawned, divided by the straight line. Measured from spawn, not from the bot's last stop, so a
-- detour out of one building isn't blamed on the next target.
local function detourFromSpawn(goal: Vector3): number?
	if not spawnPosition then
		return nil
	end
	local path = computePath(spawnPosition, goal)
	return if path then detourOf(spawnPosition, goal, path:GetWaypoints()) else nil
end

-- One look at every far target not looked at yet, nearest first. Tells the server each answer as it
-- comes, so a run that ends midway loses nothing.
local function checkFarOnce(id: number, tries: { [string]: number })
	local from = spawnPosition
	if not from then
		return
	end
	local unchecked = {}
	for _, target in knownTargets do
		if farAccess[target.key] == nil and (tries[target.key] or 0) < 3 and farFromSpawn(target) then
			table.insert(unchecked, target)
		end
	end
	table.sort(unchecked, function(a, b): boolean
		return (a.position - from).Magnitude < (b.position - from).Magnitude
	end)
	local tooFar = {}
	for _, target in unchecked do
		if (target.position - from).Magnitude > PATH_LIMIT then
			farAccess[target.key] = "closed"
			table.insert(tooFar, target.key)
		end
	end
	for i = 1, #tooFar, FAR_BATCH do
		send("far", { closed = table.move(tooFar, i, math.min(i + FAR_BATCH - 1, #tooFar), 1, {}) })
	end
	for _, target in unchecked do
		if farAccess[target.key] then
			continue
		end
		local path, failed = computePath(from, target.position)
		if not running or phaseId ~= id then
			return
		end
		if path then
			farAccess[target.key] = "open"
			send("far", { open = { target.key } })
		elseif failed then
			-- Roblox couldn't answer. Not "no path": try again on the next look, and after three tries
			-- leave it out of the far list, so it counts as never reached.
			tries[target.key] = (tries[target.key] or 0) + 1
			if tries[target.key] >= 3 then
				send("far", { skipped = { target.key } })
			end
		else
			farAccess[target.key] = "closed"
			send("far", { closed = { target.key } })
		end
	end
end

-- Runs beside the bot, because each look takes a moment.
local function checkFarTargets(id: number)
	local tries: { [string]: number } = {}
	while running and phaseId == id do
		local ok, err = pcall(checkFarOnce, id, tries)
		if phaseId ~= id then
			return
		end
		farPending = false
		if not ok then
			send("note", { message = "far targets not checked: " .. string.sub(tostring(err), 1, 200) })
			return
		end
		task.wait(1)
	end
end

local walkToInner: (Vector3, number) -> (boolean, string)

-- What a developer would call this part: the character it belongs to, or its place in the Explorer.
local function nameOf(part: BasePart): string
	local model = part:FindFirstAncestorOfClass("Model")
	while model and model ~= Workspace do
		if model:FindFirstChildOfClass("Humanoid") then
			return model.Name
		end
		model = model:FindFirstAncestorOfClass("Model")
	end
	return (string.gsub(part:GetFullName(), "^Workspace%.", ""))
end

-- The solid thing right in front of the bot, on its way to `toward`. nil when nothing solid is there.
-- A box pushed forward against real shapes, starting just behind the bot and above its feet, so the
-- floor and small steps don't count, and neither does a building the bot is standing inside.
local function solidAhead(root: BasePart, toward: Vector3): BasePart?
	local flat = Vector3.new(toward.X - root.Position.X, 0, toward.Z - root.Position.Z)
	if flat.Magnitude < 0.1 then
		return nil
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character :: Instance }
	params.RespectCanCollide = true
	local direction = flat.Unit
	local start = root.Position - direction
	local hit = Workspace:Blockcast(
		CFrame.lookAt(start, start + direction),
		Vector3.new(2, 3.5, 0.5),
		direction * 4,
		params
	)
	return if hit then hit.Instance else nil
end

local headingFor: string? = nil -- the target the bot is walking to; nil while it wanders

-- Tells the server, which needs it when the bot dies. Not an event: it only updates the bot's record.
local function setHeading(key: string?)
	headingFor = key
	send("heading", { target = key })
end

-- A walk that ended early: the place, what was in the way, and where the bot was going.
local function reportBlocked(toward: Vector3, seconds: number, onlyIfSolid: boolean)
	local _, root = getCharacter()
	if not root then
		return
	end
	local ok, part = pcall(solidAhead, root, toward)
	local by = if ok then part else nil
	if onlyIfSolid and not by then
		return
	end
	send("blocked", {
		pos = arr(root.Position),
		target = headingFor,
		seconds = round(seconds),
		by = if by then cut(nameOf(by), 120) else nil,
		byPos = if by then arr(by.Position) else nil,
		lookFailed = if ok then nil else true,
	})
end

-- The game's own walk speed, remembered so the bot can always go back to it. If the game changes
-- WalkSpeed (a speed upgrade), that becomes the new base.
local baseSpeed: number? = nil
local boostedTo: number? = nil
-- Solid ground under every point of the next few studs of travel? An edge, gap or lava means no:
-- a fast run-up there would jump farther than a real player can.
local function groundAhead(from: Vector3, to: Vector3): boolean
	local flat = Vector3.new(to.X - from.X, 0, to.Z - from.Z)
	local reach = math.min(flat.Magnitude + 4, 12)
	if flat.Magnitude < 0.5 then
		return true
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character :: Instance }
	local dir = flat.Unit
	for d = 2, reach, 2 do
		local origin = from + dir * d
		local hit = Workspace:Raycast(origin, Vector3.new(0, -8, 0), params)
		if not hit or hit.Instance:FindFirstChildOfClass("TouchTransmitter") then
			return false -- nothing to stand on, or a touch part (lava, traps) underfoot
		end
	end
	return true
end

-- A real jump. Setting Humanoid.Jump alone does nothing here: Roblox's control script resets it
-- every frame (seen in Studio on 2026-12-19). Changing state is what the jump button does.
local function jump(humanoid: Humanoid)
	if humanoid.FloorMaterial == Enum.Material.Air then
		return -- a player can't jump off nothing; without this the bot climbs into the sky
	end
	humanoid.Jump = true
	pcall(function()
		humanoid:ChangeState(Enum.HumanoidStateType.Jumping)
	end)
end

-- Nothing to stand on just in front of the bot: the edge of a gap or ledge.
local function edgeRightAhead(root: BasePart, direction: Vector3): boolean
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character :: Instance }
	local hit = Workspace:Raycast(root.Position + direction * 1.5, Vector3.new(0, -8, 0), params)
	return hit == nil or hit.Instance:FindFirstChildOfClass("TouchTransmitter") ~= nil
end

-- At a drop (a gap the path planner routes down into, like a lava pit), a player runs to the edge
-- and jumps across. Returns "landed" (try again from here), "died", or "timeout".
local function jumpAcross(humanoid: Humanoid, root: BasePart, toward: Vector3): string
	local flat = Vector3.new(toward.X - root.Position.X, 0, toward.Z - root.Position.Z)
	if flat.Magnitude < 0.5 then
		return "timeout"
	end
	local direction = flat.Unit
	humanoid:MoveTo(root.Position + direction * 30)
	local deadline = os.clock() + 4
	while os.clock() < deadline and running do
		local h, r = getCharacter()
		if not h or not r then
			return "died"
		end
		if edgeRightAhead(r, direction) then
			jump(h)
			break
		end
		task.wait(0.03)
	end
	-- Airborne now; wait to land (or fall).
	task.wait(0.2)
	deadline = os.clock() + 3
	while os.clock() < deadline do
		local h = getCharacter()
		if not h then
			return "died"
		end
		if h.FloorMaterial ~= Enum.Material.Air then
			h:MoveTo(h.RootPart and h.RootPart.Position or root.Position) -- stop running on
			return "landed"
		end
		task.wait(0.05)
	end
	return "timeout"
end

local function setFast(humanoid: Humanoid, fast: boolean)
	if SPEED <= 1 then
		return
	end
	if humanoid.WalkSpeed ~= boostedTo then
		baseSpeed = humanoid.WalkSpeed
	end
	local base = baseSpeed or humanoid.WalkSpeed
	if fast and humanoid.FloorMaterial ~= Enum.Material.Air then
		boostedTo = base * SPEED
		humanoid.WalkSpeed = boostedTo
	else
		boostedTo = nil
		humanoid.WalkSpeed = base
	end
end

local function walkTo(goal: Vector3): (boolean, string)
	local humanoid, root = getCharacter()
	if not humanoid or not root then
		return false, "no_character"
	end
	local ok, how = walkToInner(goal, 0)
	humanoid = getCharacter()
	if humanoid then
		setFast(humanoid, false)
	end
	return ok, how
end

walkToInner = function(goal: Vector3, depth: number): (boolean, string)
	local humanoid, root = getCharacter()
	if not humanoid or not root then
		return false, "no_character"
	end

	local path = computePath(root.Position, goal)
	if path then
		local waypoints = path:GetWaypoints()
		for i, waypoint in waypoints do
			if not running then
				return false, "stopped"
			end
			humanoid, root = getCharacter()
			if not humanoid then
				return false, "died"
			end
			if closeTo(goal, ARRIVE_DISTANCE) then
				return true, "path"
			end
			-- Game speed for this step if it, or the step after it, jumps or changes height.
			local nextPoint = waypoints[i + 1]
			-- Waypoints sit on the ground, so compare with the previous waypoint, not the bot's body.
			local previous = waypoints[i - 1]
			local level = (previous == nil or math.abs(waypoint.Position.Y - previous.Position.Y) < 1.5)
				and waypoint.Action ~= Enum.PathWaypointAction.Jump
				and not (nextPoint and nextPoint.Action == Enum.PathWaypointAction.Jump)
			local safe = groundAhead(root.Position, waypoint.Position)
			setFast(humanoid, level and safe)
			if not safe and waypoint.Position.Y < root.Position.Y - 6 and depth < 2 then
				-- The route drops into a pit. Jump it like a player, then plan again from wherever we are.
				setFast(humanoid, false)
				local result = jumpAcross(humanoid, root :: BasePart, goal)
				if result == "died" then
					return false, "died"
				end
				return walkToInner(goal, depth + 1)
			end
			if waypoint.Action == Enum.PathWaypointAction.Jump then
				-- Still in the air from the last jump: land first, or this one is lost.
				local landBy = os.clock() + 0.5
				while humanoid.FloorMaterial == Enum.Material.Air and os.clock() < landBy do
					task.wait(0.03)
				end
				jump(humanoid)
			end
			humanoid:MoveTo(waypoint.Position)
			local stepStarted = os.clock()
			if not waitMoveFinished(humanoid, 4) then
				-- Bumping into the thing we walked up to is arriving, not being blocked.
				if closeTo(goal, ARRIVE_DISTANCE) then
					return true, "path"
				end
				if running and getCharacter() then
					reportBlocked(waypoint.Position, os.clock() - stepStarted, false)
				end
				return false, "blocked"
			end
		end
		return true, "path"
	end

	-- No path: do what a new player does, walk straight at it and jump now and then.
	setFast(humanoid, false)
	humanoid:MoveTo(goal)
	local t0 = os.clock()
	while os.clock() - t0 < 6 and running do
		humanoid, root = getCharacter()
		if not humanoid or not root then
			return false, "died"
		end
		if (root.Position - goal).Magnitude < ARRIVE_DISTANCE then
			return true, "direct"
		end
		-- At an edge, jump like a player would, so a gap that can be jumped isn't reported as
		-- impossible. Otherwise hop now and then, as players do when walking into something.
		local toGoal = Vector3.new(goal.X - root.Position.X, 0, goal.Z - root.Position.Z)
		local atEdge = toGoal.Magnitude > 1
			and not groundAhead(root.Position, root.Position + toGoal.Unit * 3)
		if atEdge or rng:NextNumber() < 0.3 then
			jump(humanoid)
		end
		task.wait(if atEdge then 0.05 else 0.3)
	end
	if running then
		reportBlocked(goal, os.clock() - t0, true)
	end
	return false, "no_path"
end

local function interact(target)
	if target.kind == "prompt" and target.prompt then
		local prompt: ProximityPrompt = target.prompt
		return pcall(function()
			prompt:InputHoldBegin()
			task.wait(prompt.HoldDuration + 0.2)
			prompt:InputHoldEnd()
		end)
	end
	if target.kind == "touch" and target.part then
		-- A coin only counts when the bot actually walks into it, like a player has to.
		local part: BasePart = target.part
		local humanoid, root = getCharacter()
		if not humanoid or not root then
			return false
		end
		humanoid:MoveTo(Vector3.new(part.Position.X, root.Position.Y, part.Position.Z))
		local deadline = os.clock() + 2
		while os.clock() < deadline and running do
			_, root = getCharacter()
			if not part.Parent or not root then
				break
			end
			local flat = Vector3.new(part.Position.X - root.Position.X, 0, part.Position.Z - root.Position.Z)
			if flat.Magnitude < part.Size.Magnitude / 2 + 1 then
				return true
			end
			task.wait(0.1)
		end
		return part.Parent == nil -- the game removed it on touch
	end
	return true -- walking up to an NPC is the interaction
end

local function wanderPoint(root: BasePart): Vector3?
	local angle = rng:NextNumber(0, math.pi * 2)
	local radius = rng:NextNumber(15, 50)
	local origin = root.Position + Vector3.new(math.cos(angle) * radius, 30, math.sin(angle) * radius)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character :: Instance }
	local hit = Workspace:Raycast(origin, Vector3.new(0, -100, 0), params)
	return if hit then hit.Position else nil
end

-- Buttons that are off screen or too small to tap, as this window shows them.
local function isShown(gui: GuiObject): boolean
	local node: Instance? = gui
	while node and not node:IsA("ScreenGui") do
		if node:IsA("GuiObject") and not node.Visible then
			return false
		end
		node = node.Parent
	end
	return node ~= nil and (node :: ScreenGui).Enabled
end

local function checkUi()
	local playerGui = player:FindFirstChildOfClass("PlayerGui")
	local camera = Workspace.CurrentCamera
	if not playerGui or not camera then
		return
	end
	local viewport = camera.ViewportSize
	local issues = {}
	for _, d in playerGui:GetDescendants() do
		if d:IsA("GuiButton") and isShown(d) then
			local screenGui = d:FindFirstAncestorOfClass("ScreenGui")
			local name = (if screenGui then screenGui.Name .. "." else "") .. d.Name
			local pos, size = d.AbsolutePosition, d.AbsoluteSize
			if size.X <= 0 or size.Y <= 0 then
				continue -- zero-size buttons draw nothing (e.g. Roblox's hidden chat controls)
			end
			local right, bottom = pos.X + size.X, pos.Y + size.Y
			if right <= 0 or bottom <= 0 or pos.X >= viewport.X or pos.Y >= viewport.Y then
				table.insert(issues, { name = name, issue = "completely off screen" })
			elseif pos.X < 0 or pos.Y < 0 or right > viewport.X or bottom > viewport.Y then
				table.insert(issues, { name = name, issue = "partly off screen" })
			end
			if math.min(size.X, size.Y) < 36 then
				table.insert(issues, {
					name = name,
					issue = string.format("small to tap (%dx%d px, aim for 44+)", size.X, size.Y),
				})
			end
		end
	end
	if #issues > 0 then
		send("ui", { issues = issues, viewport = { viewport.X, viewport.Y } })
	end
end

local function finish(reason: string)
	if not running then
		return
	end
	running = false
	local count = 0
	for _ in reached do
		count += 1
	end
	send("done", { reason = reason, cellsVisited = cellsVisited, reachedCount = count })
end

-- While fast, keep checking: the moment the ground ahead ends or the bot leaves the floor, go back
-- to the game's speed, before any jump or fall.
task.spawn(function()
	while alive do
		local humanoid, root = getCharacter()
		if humanoid and root and boostedTo ~= nil and humanoid.WalkSpeed == boostedTo then
			local v = root.AssemblyLinearVelocity
			if
				humanoid.FloorMaterial == Enum.Material.Air
				or not groundAhead(root.Position, root.Position + Vector3.new(v.X, 0, v.Z) * 0.4)
			then
				setFast(humanoid, false)
			end
		end
		task.wait(0.05)
	end
end)

-- Looks around, and tells the server about anything new.
local function refreshTargets()
	knownTargets = scanTargets()
	local newTargets = {}
	for _, target in knownTargets do
		if not sentTargets[target.key] then
			sentTargets[target.key] = true
			table.insert(newTargets, { name = target.key, kind = target.kind, pos = arr(target.position) })
		end
	end
	if #newTargets > 0 then
		send("targets", { list = newTargets })
	end
end

-- One phase: play as `persona` until done, out of time, or gave up.
local function playPhase()
	do
		-- The character can load late on a slow machine. Without a spawn point there is no detour, so
		-- say so instead of letting "Hard to find" go quiet.
		local deadline = os.clock() + 10
		local _, root = getCharacter()
		while not root and os.clock() < deadline do
			task.wait(0.5)
			_, root = getCharacter()
		end
		spawnPosition = if root then root.Position else nil
	end
	send("note", { message = "started", persona = persona })
	if not spawnPosition then
		send("note", { message = "spawn point unknown: no detour measured this run" })
	end
	phaseId += 1
	refreshTargets() -- before the far check: the server ignores far answers about targets it doesn't know
	farPending = spawnPosition ~= nil
	farDeadline = os.clock() + FAR_CHECK_SECONDS
	task.spawn(checkFarTargets, phaseId)
	task.delay(5, checkUi)
	task.delay(30, function()
		if running then
			checkUi()
		end
	end)

	while running do
		local idle = os.clock() - lastProgress
		if os.clock() - started > TIME_LIMIT then
			finish("time_limit")
			break
		end
		if idle > STALL_SECONDS and not stallReported then
			stallReported = true
			local _, root = getCharacter()
			send("stall", {
				pos = if root then arr(root.Position) else nil,
				idleSeconds = math.floor(idle),
				target = headingFor,
			})
		end
		if idle > GIVE_UP_SECONDS then
			finish("gave_up")
			break
		end

		local humanoid, root = getCharacter()
		if not humanoid or not root then
			task.wait(0.5)
			continue
		end

		refreshTargets()

		local target = chooseTarget(knownTargets, root)
		if
			persona == "explorer"
			and target == nil
			and not (farPending and os.clock() < farDeadline)
			and os.clock() - lastReached > EXPLORER_DONE_SECONDS
		then
			-- Tried every target and wandering stopped finding new places: done, don't burn the clock.
			finish("nothing_left_to_try")
			break
		end
		if persona == "explorer" and (target == nil or rng:NextNumber() < 0.4) then
			local point = wanderPoint(root)
			if point then
				setHeading(nil)
				walkTo(point)
			end
		elseif target then
			if farAccess[target.key] == "closed" then
				-- Close enough to try anyway. From now on it counts like any other target.
				farAccess[target.key] = "open"
				send("far", { open = { target.key } })
			end
			setHeading(target.key)
			local ok, how = walkTo(target.position)
			local _, rootNow = getCharacter()
			local close = rootNow ~= nil and (rootNow.Position - target.position).Magnitude < REACH_DISTANCE
			local interacted = ok and close and interact(target) ~= false
			if ok and close and not interacted then
				how = "interact_failed"
			end
			if interacted then
				reached[target.key] = true
				lastReached = os.clock()
				progress()
				send("reached", {
					target = target.key,
					kind = target.kind,
					via = how,
					detour = if how == "path" then detourFromSpawn(target.position) else nil,
				})
			else
				failures[target.key] = (failures[target.key] or 0) + 1
				if failures[target.key] >= MAX_FAILURES then
					send("unreachable", {
						target = target.key,
						kind = target.kind,
						reason = how,
						pos = if rootNow then arr(rootNow.Position) else nil,
					})
				end
			end
		elseif persona == "goal_seeker" and farPending and os.clock() < farDeadline then
			-- A far target may still turn out to be walkable. Our own wait is not the bot being stuck.
			lastProgress += task.wait(0.3)
		elseif persona ~= "explorer" then
			finish("nothing_left_to_try")
			break
		end

		task.wait(0.2)
	end
end

-- Start from a clean slate, like a different new player joining.
local function resetPhase()
	GIVE_UP_SECONDS = (if persona == "impatient" then 30 else 60) / SPEED
	started = os.clock()
	lastProgress = os.clock()
	lastReached = os.clock()
	stallReported = false
	visitedCells = {}
	cellsVisited = 0
	reached = {}
	failures = {}
	hazards = {}
	farAccess = {}
	headingFor = nil
	spawnPosition = nil
	running = true
end

task.wait(2) -- let the game load like a real player would
local phase = player:GetAttribute("PlaytesterPhase") or 1
while true do
	playPhase()
	-- Solo runs: the server respawns this player and hands out the next persona. Multiplayer runs
	-- never change the phase, so the wait times out and the bot is done.
	local deadline = os.clock() + NEXT_PHASE_WAIT
	while player:GetAttribute("PlaytesterPhase") == phase and os.clock() < deadline do
		task.wait(0.25)
	end
	local nextPhase = player:GetAttribute("PlaytesterPhase")
	if nextPhase == phase or nextPhase == nil then
		break
	end
	phase = nextPhase
	persona = player:GetAttribute("PlaytesterPersona") or persona
	resetPhase()
	task.wait(2) -- the new character loads
end
alive = false
