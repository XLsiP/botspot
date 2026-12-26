-- Practice game for the bots: builds a small map and wires up coins, a guide, a shop and a bonus chest.
-- Several problems are here ON PURPOSE so the report has something to find. Each is marked "TRAP".

local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")

local map = Instance.new("Folder")
map.Name = "Map"
map.Parent = Workspace

local function part(props: { [string]: any }): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for key, value in props do
		if key ~= "Parent" then
			(p :: any)[key] = value
		end
	end
	p.Parent = props.Parent or map
	return p
end

local function addPrompt(parent: Instance, objectText: string, actionText: string): ProximityPrompt
	local prompt = Instance.new("ProximityPrompt")
	prompt.ObjectText = objectText
	prompt.ActionText = actionText
	prompt.HoldDuration = 0.3
	prompt.MaxActivationDistance = 10
	prompt.Parent = parent
	return prompt
end

-- Ground and spawn.
part({
	Name = "Ground",
	Size = Vector3.new(120, 2, 120),
	Position = Vector3.new(0, 0, 0),
	BrickColor = BrickColor.new("Bright green"),
})
local spawnLocation = Instance.new("SpawnLocation")
spawnLocation.Anchored = true
spawnLocation.Size = Vector3.new(8, 1, 8)
spawnLocation.Position = Vector3.new(0, 1.5, 0)
spawnLocation.Neutral = true
spawnLocation.Parent = map

-- leaderstats: Coins.
local collected: { [Player]: { [string]: boolean } } = {}

local function coinsOf(player: Player): IntValue?
	local leaderstats = player:FindFirstChild("leaderstats")
	local coins = leaderstats and leaderstats:FindFirstChild("Coins")
	return if coins and coins:IsA("IntValue") then coins else nil
end

Players.PlayerAdded:Connect(function(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Parent = leaderstats
	leaderstats.Parent = player
	collected[player] = {}
end)

Players.PlayerRemoving:Connect(function(player)
	collected[player] = nil
end)

-- Five coins around the spawn. Each player can collect each coin once.
for i = 1, 5 do
	local angle = (i / 5) * math.pi * 2
	local coin = part({
		Name = "Coin" .. i,
		Size = Vector3.new(2, 2, 0.5),
		Position = Vector3.new(math.cos(angle) * 22, 3, math.sin(angle) * 22),
		BrickColor = BrickColor.new("Bright yellow"),
		Material = Enum.Material.Neon,
		CanCollide = false,
	})
	coin.Touched:Connect(function(hit)
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if not player or not collected[player] or collected[player][coin.Name] then
			return
		end
		collected[player][coin.Name] = true
		local coins = coinsOf(player)
		if coins then
			coins.Value += 1
		end
	end)
end

-- Guide NPC who starts the quest.
local guide = Instance.new("Model")
guide.Name = "Guide"
local guideBody = part({
	Name = "HumanoidRootPart",
	Size = Vector3.new(2, 5, 1),
	Position = Vector3.new(-25, 3.5, 10),
	BrickColor = BrickColor.new("Bright blue"),
	Parent = guide,
})
guide.PrimaryPart = guideBody
Instance.new("Humanoid").Parent = guide
guide.Parent = map
addPrompt(guideBody, "Guide", "Talk").Triggered:Connect(function(player)
	player:SetAttribute("QuestStarted", true)
	print(player.Name .. " started the quest: collect 5 coins and buy Speed in the shop")
end)

-- Shop: a hut whose door faces away from the spawn (TRAP: hard to find).
local shopCenter = Vector3.new(35, 0, -35)
part({ Name = "ShopWallFront", Size = Vector3.new(16, 10, 1), Position = shopCenter + Vector3.new(0, 6, 8) })
part({ Name = "ShopWallLeft", Size = Vector3.new(1, 10, 16), Position = shopCenter + Vector3.new(-8, 6, 0) })
part({ Name = "ShopWallRight", Size = Vector3.new(1, 10, 16), Position = shopCenter + Vector3.new(8, 6, 0) })
part({
	Name = "ShopWallBackLeft",
	Size = Vector3.new(5, 10, 1),
	Position = shopCenter + Vector3.new(-5.5, 6, -8),
})
part({
	Name = "ShopWallBackRight",
	Size = Vector3.new(5, 10, 1),
	Position = shopCenter + Vector3.new(5.5, 6, -8),
})
part({ Name = "ShopRoof", Size = Vector3.new(17, 1, 17), Position = shopCenter + Vector3.new(0, 11.5, 0) })
local counter = part({
	Name = "ShopCounter",
	Size = Vector3.new(6, 3, 2),
	Position = shopCenter + Vector3.new(0, 2.5, 2),
	BrickColor = BrickColor.new("Brown"),
})
addPrompt(counter, "Shop", "Buy Speed (5 coins)").Triggered:Connect(function(player)
	local coins = coinsOf(player)
	if not coins or coins.Value < 5 then
		return
	end
	coins.Value -= 5
	local humanoid = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.WalkSpeed = 24
	end
end)

-- Bonus island across a gap too wide to jump (TRAP), with lava below. The gap is 18 studs (z 60 to
-- 78). In Studio on 2026-12-19 bots jumping at the edge landed about z 69 at normal speed (16) and
-- about z 72 with the shop's Speed (24). It was 9 studs before that day, and a bot cleared it.
part({
	Name = "BonusIsland",
	Size = Vector3.new(16, 2, 16),
	Position = Vector3.new(0, 0, 86),
	BrickColor = BrickColor.new("Sand yellow"),
})
local lava = part({
	Name = "Lava",
	Size = Vector3.new(120, 1, 18),
	Position = Vector3.new(0, -6, 69),
	BrickColor = BrickColor.new("Really red"),
	Material = Enum.Material.Neon,
})
lava.Touched:Connect(function(hit)
	local humanoid = hit.Parent and hit.Parent:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.Health = 0
	end
end)
local chest = part({
	Name = "BonusChest",
	Size = Vector3.new(3, 2, 2),
	Position = Vector3.new(0, 2, 89),
	BrickColor = BrickColor.new("Gold"),
})
addPrompt(chest, "Bonus Chest", "Open").Triggered:Connect(function(player)
	local coins = coinsOf(player)
	if coins then
		coins.Value += 10
	end
end)

-- A lost crate floating off the edge of the map, with no way to walk there (TRAP: never reached). Bots
-- that run at it fall off the edge. Before ship 018 the explorer jumped in mid-air here and flew away.
local lostCrate = part({
	Name = "LostCrate",
	Size = Vector3.new(3, 3, 3),
	Position = Vector3.new(-150, 2, 0),
	BrickColor = BrickColor.new("Reddish brown"),
})
addPrompt(lostCrate, "Lost Crate", "Open")

-- Two islands a new player can't walk to yet (TRAP: listed as far away, never as missed, and no bot runs
-- off the edge toward them). One is close enough for Roblox to look for a path (3,000 studs), one isn't.
for name, x in { ["Far Shop"] = 1000, ["Later World"] = 4000 } do
	local island = Vector3.new(x, 0, 0)
	part({ Name = "FarIsland", Size = Vector3.new(60, 2, 60), Position = island })
	local stand =
		part({ Name = "Stand", Size = Vector3.new(6, 3, 2), Position = island + Vector3.new(0, 2.5, 0) })
	addPrompt(stand, name, "Visit")
end

-- Five wanderers that never stand still (TRAP: they must stay five targets, printed as one entry).
for i = 1, 5 do
	local wanderer = Instance.new("Model")
	wanderer.Name = "Wanderer"
	local body = part({
		Name = "HumanoidRootPart",
		Size = Vector3.new(2, 5, 1),
		Position = Vector3.new(-40 + i * 4, 3.5, 40),
		BrickColor = BrickColor.new("Bright violet"),
		CanCollide = false,
		Parent = wanderer,
	})
	wanderer.PrimaryPart = body
	Instance.new("Humanoid").Parent = wanderer
	wanderer.Parent = map
	task.spawn(function()
		local home = body.Position
		while body.Parent do
			local angle = os.clock() * 0.5 + i
			body.Position = home + Vector3.new(math.cos(angle) * 10, 0, math.sin(angle) * 10)
			task.wait(0.1)
		end
	end)
end

-- A well in a small room whose keeper stands in the only doorway (TRAP: "What blocked bots" names the
-- Gatekeeper). Roblox's path planner ignores characters, so bots walk straight into one.
local room = Vector3.new(48, 6, 25)
part({ Name = "WellWallBack", Size = Vector3.new(1, 10, 14), Position = room + Vector3.new(7, 0, 0) })
part({ Name = "WellWallLeft", Size = Vector3.new(14, 10, 1), Position = room + Vector3.new(0, 0, -7) })
part({ Name = "WellWallRight", Size = Vector3.new(14, 10, 1), Position = room + Vector3.new(0, 0, 7) })
for _, side in { -1, 1 } do
	part({
		Name = "WellWallFront",
		Size = Vector3.new(1, 10, 4),
		Position = room + Vector3.new(-7, 0, side * 5),
	})
end
local well = part({ Name = "Well", Size = Vector3.new(3, 3, 3), Position = room + Vector3.new(4, -3.5, 0) })
addPrompt(well, "Old Well", "Drink")

local function character(name: string, position: Vector3, size: Vector3): (Model, Part)
	local model = Instance.new("Model")
	model.Name = name
	local body = part({ Name = "HumanoidRootPart", Size = size, Position = position, Parent = model })
	model.PrimaryPart = body
	Instance.new("Humanoid").Parent = model
	model.Parent = map
	return model, body
end
character("Gatekeeper", room + Vector3.new(-7, -2.5, 0), Vector3.new(1, 5, 5))

-- A guard that hurts anyone who comes close (TRAP: "How bots died" says the Angry Guard was close by).
local _, guardBody = character("Angry Guard", Vector3.new(-50, 3.5, -50), Vector3.new(2, 5, 1))
task.spawn(function()
	while guardBody.Parent do
		for _, player in Players:GetPlayers() do
			local model = player.Character
			local root = model and model:FindFirstChild("HumanoidRootPart")
			local humanoid = model and model:FindFirstChildOfClass("Humanoid")
			if root and root:IsA("BasePart") and humanoid then
				if (root.Position - guardBody.Position).Magnitude < 8 then
					humanoid:TakeDamage(100)
				end
			end
		end
		task.wait(0.2)
	end
end)

-- Daily reward crate near the spawn, easy to reach.
local crate = part({
	Name = "DailyRewardCrate",
	Size = Vector3.new(3, 3, 3),
	Position = Vector3.new(-30, 2.5, -25),
	BrickColor = BrickColor.new("Reddish brown"),
})
addPrompt(crate, "Daily Reward", "Claim").Triggered:Connect(function(player)
	-- TRAP: a real-looking bug. There is no Gems stat, so this errors every time.
	local gems = (player :: any).leaderstats.Gems
	gems.Value += 10
end)
