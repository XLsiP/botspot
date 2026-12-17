-- Practice game HUD. The two problems here are ON PURPOSE (marked "TRAP").

local Players = game:GetService("Players")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local gui = Instance.new("ScreenGui")
gui.Name = "Hud"
gui.ResetOnSpawn = false

local coinsLabel = Instance.new("TextLabel")
coinsLabel.Name = "CoinsLabel"
coinsLabel.Size = UDim2.fromOffset(160, 40)
coinsLabel.Position = UDim2.fromOffset(16, 16)
coinsLabel.TextScaled = true
coinsLabel.Text = "Coins: 0"
coinsLabel.Parent = gui

-- TRAP: hangs off the right edge of the screen.
local shopButton = Instance.new("TextButton")
shopButton.Name = "ShopButton"
shopButton.Size = UDim2.fromOffset(140, 50)
shopButton.Position = UDim2.new(1, -60, 0.5, 0)
shopButton.Text = "Shop"
shopButton.TextScaled = true
shopButton.Parent = gui

-- TRAP: far too small to tap on a phone.
local helpButton = Instance.new("TextButton")
helpButton.Name = "HelpButton"
helpButton.Size = UDim2.fromOffset(20, 20)
helpButton.Position = UDim2.fromOffset(16, 64)
helpButton.Text = "?"
helpButton.Parent = gui

gui.Parent = playerGui

local leaderstats = player:WaitForChild("leaderstats")
local coins = leaderstats:WaitForChild("Coins") :: IntValue
local function update()
	coinsLabel.Text = "Coins: " .. coins.Value
end
coins.Changed:Connect(update)
update()
