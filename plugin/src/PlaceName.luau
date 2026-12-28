--!strict
-- What a report calls the game. No Roblox services, so Lune can test it; CurrentPlace.luau looks the names up.

local PlaceName = {}

local UNTITLED = "Untitled place"
-- What Roblox calls every game while it runs: "Game" on the server, "Ugc" on a player's side.
local RUNTIME_NAMES = { Game = true, Ugc = true }

local function trim(text: string): string
	return (string.gsub(text, "^%s+", ""):gsub("%s+$", ""))
end

-- studioName: the open place's name in the edit window (a local file's can end in .rbxl or .rbxlx).
-- publishedName: the name on the place's Roblox page, or nil when it isn't published or couldn't be read.
function PlaceName.pick(studioName: string, publishedName: string?): string
	if publishedName then
		local published = trim(publishedName)
		if published ~= "" then
			return published
		end
	end
	local name = trim(studioName)
	local withoutEnding = string.match(name, "^(.*)%.[rR][bB][xX][lL][xX]?$")
	if withoutEnding then
		name = trim(withoutEnding)
	end
	if name == "" or RUNTIME_NAMES[name] then
		return UNTITLED
	end
	return name
end

return PlaceName
