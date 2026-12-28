--!strict
-- Finds the open place's name. Only right in the edit window: during a playtest, game.Name is just "Game".

local MarketplaceService = game:GetService("MarketplaceService")

local PlaceName = require(script.Parent.PlaceName)

local LOOKUP_SECONDS = 5

local CurrentPlace = {}

-- The name on the place's Roblox page. nil when it isn't published, or Roblox doesn't answer in time.
local function publishedName(): string?
	-- An unpublished place has no GameId, but its PlaceId can be the template's, e.g. "Baseplate".
	if game.GameId == 0 or game.PlaceId == 0 then
		return nil
	end
	local found: string? = nil
	local finished = false
	task.spawn(function()
		local ok, info = pcall(function()
			return MarketplaceService:GetProductInfoAsync(game.PlaceId, Enum.InfoType.Asset)
		end)
		if ok and type(info) == "table" and type(info.Name) == "string" then
			found = info.Name
		end
		finished = true
	end)
	local deadline = os.clock() + LOOKUP_SECONDS
	while not finished and os.clock() < deadline do
		task.wait()
	end
	return found
end

-- Studio's own name for the place, without asking Roblox.
function CurrentPlace.quickName(): string
	return PlaceName.pick(game.Name, nil)
end

-- Yields for up to LOOKUP_SECONDS on a published place.
function CurrentPlace.name(): string
	return PlaceName.pick(game.Name, publishedName())
end

return CurrentPlace
