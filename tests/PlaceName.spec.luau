-- PlaceName.luau: what a report calls the game.
local PlaceName = require("../plugin/src/PlaceName")

return {
	["a published place uses the name on its Roblox page"] = function(t)
		t.equal(PlaceName.pick("Place1", "Hollow Suns"), "Hollow Suns")
		t.equal(PlaceName.pick("Hollow Suns.rbxl", "  Hollow Suns \n"), "Hollow Suns")
	end,

	["a local file uses its file name without the ending"] = function(t)
		t.equal(PlaceName.pick("Hollow Suns.rbxl", nil), "Hollow Suns")
		t.equal(PlaceName.pick("hollow-suns.RBXLX", nil), "hollow-suns")
		t.equal(PlaceName.pick("Place1", nil), "Place1")
	end,

	["only a real file ending is cut"] = function(t)
		t.equal(PlaceName.pick("Obby v1.5", nil), "Obby v1.5")
		t.equal(PlaceName.pick("My rbxl", nil), "My rbxl")
	end,

	["a failed or empty lookup falls back to Studio's name"] = function(t)
		t.equal(PlaceName.pick("Tower of Cheese", ""), "Tower of Cheese")
		t.equal(PlaceName.pick("Tower of Cheese", "   "), "Tower of Cheese")
	end,

	["names Roblox gives every game never pass for this game's name"] = function(t)
		t.equal(PlaceName.pick("Game", nil), "Untitled place")
		t.equal(PlaceName.pick("Ugc", nil), "Untitled place")
		t.equal(PlaceName.pick("", nil), "Untitled place")
		t.equal(PlaceName.pick(".rbxl", nil), "Untitled place")
		t.equal(PlaceName.pick("Place1", "Game"), "Game")
	end,
}
