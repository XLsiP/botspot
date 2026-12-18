--!strict
-- Turns a raw run report into a few plain-English lines for the Output window.
-- Pure: takes the decoded report table, returns strings. No Roblox services.

local Summary = {}

local HOTSPOT_CELL = 16
-- Scripts Roblox puts into every game (chat, camera, controls, sounds). Their errors are Roblox's,
-- not the developer's, so the summary hides them and says how many it hid. The raw report keeps them.
local ROBLOX_SCRIPTS = {
	"ChatScript",
	"ChatServiceRunner",
	"BubbleChat",
	"PlayerModule",
	"PlayerScriptsLoader",
	"RbxCharacterSounds",
}

local function fromRobloxScript(message: string): boolean
	if string.find(message, "^CoreGui%.") or string.find(message, "^CorePackages%.") then
		return true
	end
	for _, name in ROBLOX_SCRIPTS do
		if string.find(message, "%." .. name .. "[%.:]") then
			return true
		end
	end
	return false
end
-- A target whose walking path averages this many times the straight-line distance is hard to find
-- (a door on the far side, a maze). Open ground is about 1.0 to 1.2.
local HARD_TO_FIND_DETOUR = 1.3

local function count(t: any): number
	local n = 0
	if type(t) == "table" then
		for _ in t do
			n += 1
		end
	end
	return n
end

local function plural(n: number, word: string): string
	return string.format("%d %s%s", n, word, if n == 1 then "" else "s")
end

local function sortedKeys(t: { [string]: any }): { string }
	local keys = {}
	for k in t do
		table.insert(keys, k)
	end
	table.sort(keys)
	return keys
end

function Summary.build(report: any): { string }
	local lines: { string } = {}
	local bots = if type(report.bots) == "table" then report.bots else {}
	local botCount = #bots

	table.insert(
		lines,
		string.format(
			"[AI Playtester] %s, %.0f s (limit %d s), ended: %s",
			plural(botCount, "bot"),
			tonumber(report.duration) or 0,
			tonumber(report.timeLimit) or 0,
			tostring(report.endReason or "unknown")
		)
	)

	-- One line per bot.
	for _, bot in bots do
		table.insert(
			lines,
			string.format(
				"  Bot %d (%s): %s at %.0f s, %s, %s explored, reached %s",
				tonumber(bot.id) or 0,
				tostring(bot.persona),
				tostring(bot.endReason or "time_limit"),
				tonumber(bot.endedAt) or 0,
				plural(tonumber(bot.deaths) or 0, "death"),
				plural(tonumber(bot.cellsVisited) or 0, "area"),
				plural(count(bot.reached), "target")
			)
		)
	end

	-- How many bots reached each target.
	local targets: { [string]: any } = if type(report.targets) == "table" then report.targets else {}
	local never: { string } = {}
	local some: { string } = {}
	for _, name in sortedKeys(targets) do
		local reachedBy = 0
		for _, bot in bots do
			if type(bot.reached) == "table" and bot.reached[name] ~= nil then
				reachedBy += 1
			end
		end
		if reachedBy == 0 then
			table.insert(never, name)
		elseif reachedBy < botCount then
			table.insert(some, string.format("%s (%d/%d)", name, reachedBy, botCount))
		end
	end
	if #never > 0 then
		table.insert(lines, "  Never reached by any bot: " .. table.concat(never, "; "))
	end
	if #some > 0 then
		table.insert(lines, "  Reached by only some bots: " .. table.concat(some, "; "))
	end

	-- Targets the bots had to walk far around to reach.
	local detours: { [string]: { number } } = {}
	for _, bot in bots do
		for _, event in (if type(bot.events) == "table" then bot.events else {}) do
			local detour = tonumber(event.detour)
			if event.kind == "reached" and type(event.target) == "string" and detour then
				detours[event.target] = detours[event.target] or {}
				table.insert(detours[event.target], detour)
			end
		end
	end
	type HardToFind = { name: string, average: number, bots: number }
	local hard: { HardToFind } = {}
	for _, name in sortedKeys(detours) do
		local total = 0
		for _, d in detours[name] do
			total += d
		end
		local average = total / #detours[name]
		if average >= HARD_TO_FIND_DETOUR then
			table.insert(hard, { name = name, average = average, bots = #detours[name] })
		end
	end
	table.sort(hard, function(a: HardToFind, b: HardToFind): boolean
		return a.average > b.average
	end)
	if #hard > 0 then
		local parts = {}
		for _, h in hard do
			table.insert(parts, string.format("%s (%.1fx, %s)", h.name, h.average, plural(h.bots, "bot")))
		end
		table.insert(
			lines,
			"  Hard to find (walk much longer than a straight line): " .. table.concat(parts, "; ")
		)
	end

	-- Where bots stalled and died, grouped into 16-stud squares.
	local function hotspots(kind: string): { string }
		local cells: { [string]: number } = {}
		for _, bot in bots do
			for _, event in (if type(bot.events) == "table" then bot.events else {}) do
				if event.kind == kind and type(event.pos) == "table" then
					local x = math.floor((tonumber(event.pos[1]) or 0) / HOTSPOT_CELL) * HOTSPOT_CELL
					local z = math.floor((tonumber(event.pos[3]) or 0) / HOTSPOT_CELL) * HOTSPOT_CELL
					local key = string.format("near (%d, %d)", x + HOTSPOT_CELL // 2, z + HOTSPOT_CELL // 2)
					cells[key] = (cells[key] or 0) + 1
				end
			end
		end
		local keys = sortedKeys(cells)
		table.sort(keys, function(a, b)
			return cells[a] > cells[b]
		end)
		local out = {}
		for i = 1, math.min(3, #keys) do
			table.insert(out, string.format("%s x%d", keys[i], cells[keys[i]]))
		end
		return out
	end
	local stalls = hotspots("stall")
	if #stalls > 0 then
		table.insert(lines, "  Stall spots (x, z): " .. table.concat(stalls, "; "))
	end
	local deaths = hotspots("death")
	if #deaths > 0 then
		table.insert(lines, "  Death spots (x, z): " .. table.concat(deaths, "; "))
	end

	-- Errors, server and client, de-duplicated.
	local seen: { [string]: boolean } = {}
	local errors: { string } = {}
	local hidden = 0
	local function addError(message: any)
		if fromRobloxScript(tostring(message)) then
			hidden += 1
			return
		end
		-- The same bug hit by different bots differs only in the player's name.
		local text = string.gsub(tostring(message), "Players%.[%w_]+", "Players.<player>")
		if not seen[text] then
			seen[text] = true
			table.insert(errors, text)
		end
	end
	for _, e in (if type(report.errors) == "table" then report.errors else {}) do
		addError(e.message)
	end
	for _, bot in bots do
		for _, e in (if type(bot.errors) == "table" then bot.errors else {}) do
			addError(e.message)
		end
	end
	if #errors > 0 then
		table.insert(lines, "  " .. plural(#errors, "unique error") .. ":")
		for i = 1, math.min(5, #errors) do
			table.insert(lines, "    " .. errors[i])
		end
	end
	if hidden > 0 then
		table.insert(
			lines,
			"  Hidden: " .. plural(hidden, "error") .. " from Roblox's own scripts (chat, camera, controls)"
		)
	end

	-- UI problems the bots saw on screen.
	local ui: { [string]: any } = if type(report.ui) == "table" then report.ui else {}
	for _, key in sortedKeys(ui) do
		local issue = ui[key]
		table.insert(lines, string.format("  UI: %s is %s", tostring(issue.name), tostring(issue.issue)))
	end

	if #lines == 1 + botCount then
		table.insert(lines, "  No problems found. Try more bots or a longer time limit.")
	end

	return lines
end

return Summary
