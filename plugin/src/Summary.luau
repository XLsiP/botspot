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

-- The 16-stud square a point falls in, named by its center.
local function cellKey(x: any, z: any): string
	local cx = math.floor((tonumber(x) or 0) / HOTSPOT_CELL) * HOTSPOT_CELL
	local cz = math.floor((tonumber(z) or 0) / HOTSPOT_CELL) * HOTSPOT_CELL
	return string.format("near (%d, %d)", cx + HOTSPOT_CELL // 2, cz + HOTSPOT_CELL // 2)
end

-- "near (8, 72) x2" for the 3 squares with the most hits, most first, then a count of the rest.
local function topCells(cells: { [string]: number }): { string }
	local keys = sortedKeys(cells)
	table.sort(keys, function(a: string, b: string): boolean
		if cells[a] ~= cells[b] then
			return cells[a] > cells[b]
		end
		return a < b -- same count: stable order, so the same report always prints the same line
	end)
	local out = {}
	for i = 1, math.min(3, #keys) do
		table.insert(out, string.format("%s x%d", keys[i], cells[keys[i]]))
	end
	-- Never drop spots silently: say how many more there were.
	local rest = 0
	for i = 4, #keys do
		rest += cells[keys[i]]
	end
	if rest > 0 then
		table.insert(out, string.format("%d more elsewhere", rest))
	end
	return out
end

local function signed(n: number): string
	if n == math.floor(n) then
		return string.format("%+d", n)
	end
	return string.format("%+.1f", n)
end

-- One line per leaderstat: how many bots' value moved between the start and end of the run.
local function statLines(bots: { any }, unit: string): { string }
	local names: { [string]: boolean } = {}
	for _, bot in bots do
		for _, side in { bot.statsStart, bot.statsEnd } do
			if type(side) == "table" then
				for name in side do
					if type(name) == "string" then
						names[name] = true
					end
				end
			end
		end
	end
	local out = {}
	for _, name in sortedKeys(names) do
		local measured, missing = 0, 0
		-- Ups and downs apart: spending coins in a shop is a drop, not a loss.
		local ups: { number } = {}
		local downs: { number } = {}
		for _, bot in bots do
			local before = if type(bot.statsStart) == "table" then tonumber(bot.statsStart[name]) else nil
			local after = if type(bot.statsEnd) == "table" then tonumber(bot.statsEnd[name]) else nil
			if before and after then
				measured += 1
				local delta = after - before
				if delta > 0 then
					table.insert(ups, delta)
				elseif delta < 0 then
					table.insert(downs, delta)
				end
			else
				missing += 1
			end
		end
		local line
		local function group(values: { number }, word: string): string
			table.sort(values)
			local low, high = values[1], values[#values]
			local range = if low == high then signed(low) else signed(low) .. " to " .. signed(high)
			return string.format("%d %s (%s)", #values, word, range)
		end
		if #ups + #downs > 0 then
			local parts = {}
			if #ups > 0 then
				table.insert(parts, group(ups, "up"))
			end
			if #downs > 0 then
				table.insert(parts, group(downs, "down"))
			end
			line = string.format(
				"  Stat %s: changed for %d of %s: %s",
				name,
				#ups + #downs,
				plural(measured, unit),
				table.concat(parts, ", ")
			)
		else
			line = string.format("  Stat %s: no bot's value changed", name)
		end
		if missing > 0 then
			line ..= string.format(" (%s had no reading)", plural(missing, unit))
		end
		if unit == "run" and #bots > 1 then
			-- Solo runs keep one player, so a coin collected in run 1 can't pay again in run 2.
			line ..= " (runs share one player, so things collected earlier don't pay again)"
		end
		table.insert(out, line)
	end
	return out
end

-- Game text (names, labels, error messages) is data: one line, clipped by characters, so it can't
-- break or flood the summary.
local function clip(text: string, max: number): string
	local flat = string.gsub(string.gsub(text, "%s+", " "), "^ ", "")
	flat = string.gsub(flat, " $", "")
	local length = utf8.len(flat)
	if length == nil then
		-- Not valid UTF-8: fall back to bytes.
		return if #flat > max then string.sub(flat, 1, max - 3) .. "..." else flat
	end
	if length <= max then
		return flat
	end
	local cut = utf8.offset(flat, max - 2)
	return string.sub(flat, 1, (cut or (max - 2)) - 1) .. "..."
end

-- Seconds and pixels as whole numbers, the same way on every platform.
local function whole(n: any): string
	return string.format("%.0f", tonumber(n) or 0)
end

-- "404 http://host:1/a/b.mp3" -> "404 /a/b.mp3". Leaves anything else as it is.
local function shortenUrls(message: string): string
	return (
		string.gsub(message, "%a+://[^/%s]*(/?[^%s%?#]*)[^%s]*", function(path: string): string
			return if path == "" then "/" else path
		end)
	)
end

-- Older reports (version 3 and 4) put client errors under each bot, used `side` instead of `kind`,
-- kept `ui` as a map keyed "name|issue", and said `cellsVisited` and `place`. Saved reports are
-- re-read (the upload button), so read both shapes.
local function allErrors(report: any, bots: { any }): { any }
	local out = {}
	for _, e in (if type(report.errors) == "table" then report.errors else {}) do
		if type(e) == "table" then
			table.insert(out, e)
		end
	end
	for _, bot in bots do
		for _, e in (if type(bot.errors) == "table" then bot.errors else {}) do
			if type(e) == "table" then
				table.insert(out, e)
			end
		end
	end
	return out
end

local function uiList(report: any): { any }
	local ui = if type(report.ui) == "table" then report.ui else {}
	if #ui > 0 then
		return ui
	end
	local out = {}
	for _, key in sortedKeys(ui) do
		table.insert(out, ui[key])
	end
	return out
end

local function isFileError(e: any): boolean
	return e.kind == "http" or e.kind == "request_failed"
end

-- "    msg (x3)" lines, most first (ties: first seen), at most 5, then how many more.
-- Also returns how many unique messages there were.
local function errorLines(messages: { string }): ({ string }, number)
	local order: { string } = {}
	local counts: { [string]: number } = {}
	for _, text in messages do
		if counts[text] == nil then
			counts[text] = 0
			table.insert(order, text)
		end
		counts[text] += 1
	end
	local rank: { [string]: number } = {}
	for i, text in order do
		rank[text] = i
	end
	table.sort(order, function(a: string, b: string): boolean
		if counts[a] ~= counts[b] then
			return counts[a] > counts[b]
		end
		return rank[a] < rank[b]
	end)
	local out = {}
	for i = 1, math.min(5, #order) do
		local text = order[i]
		local times = if counts[text] > 1 then string.format(" (x%d)", counts[text]) else ""
		table.insert(out, "    " .. text .. times)
	end
	if #order > 5 then
		table.insert(out, string.format("    and %d more", #order - 5))
	end
	return out, #order
end

-- This many characters with one name (a camp of enemies) print as one entry.
local CROWD_SIZE = 4
local MAX_FAR_NAMES = 5

-- What each target is called in the summary. A crowd of same-named characters shares one entry: they
-- walk around and respawn, so listing each by where it was first seen helps nobody.
local function targetLabels(targets: { [string]: any }): { [string]: string }
	local crowd: { [string]: number } = {}
	local baseOf: { [string]: string } = {}
	for key, target in targets do
		if type(key) == "string" and type(target) == "table" and target.kind == "npc" then
			local base = string.match(key, "^(.*) @ %-?%d+,%-?%d+$")
			if base then
				baseOf[key] = base
				crowd[base] = (crowd[base] or 0) + 1
			end
		end
	end
	local labels: { [string]: string } = {}
	for key in targets do
		local base = baseOf[key]
		labels[key] = if base and crowd[base] >= CROWD_SIZE then base .. " (several)" else key
	end
	return labels
end

local MAX_DETAILS = 5
local LOOK_FAILED = "couldn't see what was in front"
local SAME_SPOT = 4 -- studs; blocked walks this close together are one place

local function isPos(pos: any): boolean
	return type(pos) == "table" and tonumber(pos[1]) ~= nil and tonumber(pos[3]) ~= nil
end

local function at(pos: any): string
	return string.format("(%s, %s)", whole(pos[1]), whole(pos[3]))
end

local function runName(bot: any, unit: string): string
	return string.format("%s %d (%s)", unit, tonumber(bot.id) or 0, tostring(bot.persona))
end

local function eventsOf(bot: any): { any }
	return if type(bot.events) == "table" then bot.events else {}
end

local function firstLines(lines: { string }): { string }
	local out = {}
	for i = 1, math.min(MAX_DETAILS, #lines) do
		table.insert(out, "    " .. lines[i])
	end
	if #lines > MAX_DETAILS then
		table.insert(out, string.format("    and %d more", #lines - MAX_DETAILS))
	end
	return out
end

-- One line per death: what was seen at that moment. Says "close by", never "killed by".
local function deathDetails(bots: { any }, unit: string, detailed: boolean): { string }
	local out = {}
	for _, bot in bots do
		for _, e in eventsOf(bot) do
			if e.kind ~= "death" or not (isPos(e.pos) or e.where == "no body left") then
				continue
			end
			local parts = {}
			local stood = if isPos(e.fellFrom) then "last solid ground at " .. at(e.fellFrom) else nil
			if e.where == "no body left" then
				table.insert(parts, "no body left (fell out of the world, or the game removed it)")
			elseif e.inAir == true then
				table.insert(parts, "in the air")
			end
			if stood then
				table.insert(parts, stood)
			end
			if type(e.over) == "string" then
				table.insert(parts, "over " .. clip(e.over, 60))
			end
			if type(e.near) == "string" then
				table.insert(
					parts,
					string.format("%s close by (%s studs)", clip(e.near, 60), whole(e.nearDistance))
				)
			end
			if #parts == 0 then
				if not detailed then
					continue -- an older report: nothing beyond the "Death spots" line
				end
				table.insert(
					parts,
					if e.grounded == true
						then "standing on the ground, no character close by"
						else "couldn't look at what was around it"
				)
			end
			if type(e.target) == "string" then
				table.insert(parts, "on the way to " .. clip(e.target, 60))
			end
			table.insert(
				out,
				(if isPos(e.pos) then at(e.pos) .. ", " else "")
					.. string.format(
						"%s at %s s: %s",
						runName(bot, unit),
						whole(e.t),
						table.concat(parts, ", ")
					)
			)
		end
	end
	return firstLines(out)
end

-- Places where something kept stopping bots: two or more blocked walks, or a blocked walk and a stall.
-- One blocked walk alone stays in the raw report: anyone bumps into something once.
local function stuckDetails(bots: { any }, unit: string): { string }
	type Spot = {
		pos: any,
		walks: number,
		stalls: number,
		seconds: number,
		runs: { string },
		goals: { string },
		by: { [string]: number },
	}
	local found: { Spot } = {}
	local function spotAt(pos: any): Spot?
		for _, spot in found do
			local dx, dz = pos[1] - spot.pos[1], pos[3] - spot.pos[3]
			if dx * dx + dz * dz <= SAME_SPOT * SAME_SPOT then
				return spot
			end
		end
		return nil
	end
	for _, bot in bots do
		for _, e in eventsOf(bot) do
			if e.kind ~= "blocked" or not isPos(e.pos) then
				continue
			end
			local spot = spotAt(e.pos)
			if not spot then
				spot =
					{ pos = e.pos, walks = 0, stalls = 0, seconds = 0, runs = {}, goals = {}, by = {} } :: Spot
				table.insert(found, spot :: Spot)
			end
			local s = spot :: Spot
			s.walks += 1
			s.seconds += tonumber(e.seconds) or 0
			local run = runName(bot, unit)
			if not table.find(s.runs, run) then
				table.insert(s.runs, run)
			end
			if type(e.target) == "string" and not table.find(s.goals, e.target) then
				table.insert(s.goals, e.target)
			end
			if e.lookFailed == true then
				s.by[LOOK_FAILED] = (s.by[LOOK_FAILED] or 0) + 1
			end
			if type(e.by) == "string" then
				local by = clip(e.by, 80) .. (if isPos(e.byPos) then " at " .. at(e.byPos) else "")
				s.by[by] = (s.by[by] or 0) + 1
			end
		end
	end
	for _, bot in bots do
		for _, e in eventsOf(bot) do
			local spot = if e.kind == "stall" and isPos(e.pos) then spotAt(e.pos) else nil
			if spot then
				spot.stalls += 1
			end
		end
	end
	local shown = {}
	for _, spot in found do
		if spot.walks + spot.stalls >= 2 then
			table.insert(shown, spot)
		end
	end
	table.sort(shown, function(a: Spot, b: Spot): boolean
		if a.walks ~= b.walks then
			return a.walks > b.walks
		end
		return at(a.pos) < at(b.pos)
	end)
	local out = {}
	for _, spot in shown do
		local by, most = "nothing solid seen in front", 0
		for _, name in sortedKeys(spot.by) do
			if spot.by[name] > most then
				by, most = if name == LOOK_FAILED then name else "against " .. name, spot.by[name]
			end
		end
		local goals = ""
		if #spot.goals > 0 then
			goals = ", on the way to " .. clip(spot.goals[1], 60)
			if #spot.goals > 1 then
				goals ..= string.format(" and %d more", #spot.goals - 1)
			end
		end
		table.insert(
			out,
			string.format(
				"%s, %s: %s, %s s%s (%s)",
				at(spot.pos),
				by,
				plural(spot.walks, "blocked walk"),
				whole(spot.seconds),
				goals,
				table.concat(spot.runs, ", ")
			)
		)
	end
	return firstLines(out)
end

-- Bots whose run ended badly: a problem even when no other line says so.
local BAD_END = { gave_up = true, crashed = true, page_closed = true, left = true }

-- Builds the summary for a version 5 report (docs/report-format.md, "Shared summary lines"), or an
-- older Roblox report. Lines shared with web/src/summary.ts are checked by tests/shared/.
function Summary.build(report: any): { string }
	local lines: { string } = {}
	local problem = false
	local function add(line: string)
		table.insert(lines, line)
	end
	local function addProblem(line: string)
		problem = true
		table.insert(lines, line)
	end

	local bots = if type(report.bots) == "table" then report.bots else {}
	local botCount = #bots
	-- Solo runs: one bot played each persona in turn, so each record is a run, not a separate bot.
	local solo = report.mode == "solo"
	local unit = if solo then "run" else "bot"
	-- Reports without a platform are older Roblox reports.
	local roblox = report.platform == nil or report.platform == "roblox"
	local exploredUnit = if report.exploredUnit == "screen" then "screen" else "area"

	add(
		string.format(
			"[BotSpot] %s, %s s (limit %s s), ended: %s",
			if solo then "1 bot, " .. plural(botCount, "run") .. " (one window)" else plural(botCount, "bot"),
			whole(report.duration),
			whole(report.timeLimit),
			tostring(report.endReason or "unknown")
		)
	)
	local game = report.game or report.place
	if type(game) == "string" and game ~= "" then
		add("  Game: " .. clip(game, 100))
	end
	-- A report that stopped early never reads as clean. Older Roblox reports said so with encodeError.
	local aborted = if type(report.aborted) == "string"
		then report.aborted
		elseif type(report.encodeError) == "string" then "the report could not be encoded: "
			.. report.encodeError
		elseif report.endReason == "aborted" then "no reason given"
		else nil
	if aborted then
		addProblem(string.format("  Run stopped early: %s. This report is incomplete.", clip(aborted, 160)))
	end
	if botCount == 0 then
		addProblem("  No bot played, so there is nothing to report on.")
	end

	-- One line per bot.
	for _, bot in bots do
		if BAD_END[bot.endReason] then
			problem = true
		end
		add(
			string.format(
				"  %s %d (%s): %s at %s s, %s, %s explored, reached %s",
				if solo then "Run" else "Bot",
				tonumber(bot.id) or 0,
				tostring(bot.persona),
				tostring(bot.endReason or "time_limit"),
				whole(bot.endedAt),
				plural(tonumber(bot.deaths) or 0, "death"),
				plural(tonumber(bot.explored or bot.cellsVisited) or 0, exploredUnit),
				plural(count(bot.reached), "target")
			)
		)
	end

	if roblox then
		for _, line in statLines(bots, unit) do
			add(line)
		end
	end

	-- How many bots reached each target.
	local targets: { [string]: any } = if type(report.targets) == "table" then report.targets else {}
	local never: { string } = {}
	local untried: { string } = {}
	local some: { string } = {}
	local far: { string } = {}
	local entryOf = if roblox then targetLabels(targets) else {}
	local members: { [string]: { string } } = {}
	for _, key in sortedKeys(targets) do
		local reached = false
		for _, bot in bots do
			reached = reached or (type(bot.reached) == "table" and bot.reached[key] ~= nil)
		end
		local label = entryOf[key] or key
		if roblox and not reached and type(targets[key]) == "table" and targets[key].far == true then
			-- A crowd can be partly far away: that part is listed there, whatever happened to the rest.
			if not table.find(far, label) then
				table.insert(far, label)
			end
			continue
		end
		members[label] = members[label] or {}
		table.insert(members[label], key)
	end
	table.sort(far)
	for _, name in sortedKeys(members) do
		local reachedBy = 0
		for _, bot in bots do
			for _, key in members[name] do
				if type(bot.reached) == "table" and bot.reached[key] ~= nil then
					reachedBy += 1
					break
				end
			end
		end
		local tried = report.triesTracked ~= true
		for _, key in members[name] do
			tried = tried or (tonumber(targets[key].tried) or 0) > 0 or targets[key].skipped == true
		end
		if reachedBy == 0 and not tried then
			table.insert(untried, clip(name, 80))
		elseif reachedBy == 0 then
			table.insert(never, name)
		elseif reachedBy < botCount then
			table.insert(some, string.format("%s (%d/%d)", clip(name, 80), reachedBy, botCount))
		end
	end
	if #never > 0 then
		for i, name in never do
			never[i] = clip(name, 80)
		end
		addProblem("  Never reached by any bot: " .. table.concat(never, "; "))
	end
	if #some > 0 then
		addProblem(
			(if solo then "  Reached in only some runs: " else "  Reached by only some bots: ")
				.. table.concat(some, "; ")
		)
	end

	-- Nobody set off for these, so the run says nothing about whether they can be reached.
	if #untried > 0 then
		add("  Not tried, so not tested (a longer run may get to them): " .. table.concat(untried, "; "))
	end

	-- Not a problem by itself: a new player often can't get to later areas. Never hidden either, in case
	-- the way there is broken.
	if #far > 0 then
		local shown = {}
		for i = 1, math.min(MAX_FAR_NAMES, #far) do
			table.insert(shown, clip(far[i], 80))
		end
		if #far > MAX_FAR_NAMES then
			table.insert(shown, string.format("and %d more", #far - MAX_FAR_NAMES))
		end
		add(
			"  Far away, no walking path found (fine if locked at the start, otherwise check the way there): "
				.. table.concat(shown, "; ")
		)
	end

	-- Targets the bots had to walk far around to reach (Roblox measures walking paths).
	if roblox then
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
				table.insert(parts, string.format("%s (%.1fx, %s)", h.name, h.average, plural(h.bots, unit)))
			end
			addProblem(
				"  Hard to find (walk much longer than a straight line): " .. table.concat(parts, "; ")
			)
		end
	end

	-- Where bots died and stalled: by 16-unit square when the event has a position, otherwise by
	-- the game's label (deaths) or by run (stalls).
	local function spots(kind: string): ({ [string]: number }, { [string]: number }, { string })
		local cells: { [string]: number } = {}
		local labels: { [string]: number } = {}
		local runs: { string } = {}
		for _, bot in bots do
			for _, event in (if type(bot.events) == "table" then bot.events else {}) do
				if event.kind == kind then
					if type(event.pos) == "table" then
						local key = cellKey(event.pos[1], event.pos[3])
						cells[key] = (cells[key] or 0) + 1
					else
						local key = if type(event.where) == "string"
							then '"' .. clip(event.where, 40) .. '"'
							else "spot unknown"
						labels[key] = (labels[key] or 0) + 1
						table.insert(
							runs,
							string.format(
								"%s %d (%s) at %s s",
								unit,
								tonumber(bot.id) or 0,
								tostring(bot.persona),
								whole(event.t)
							)
						)
					end
				end
			end
		end
		return cells, labels, runs
	end
	local deathCells, deathLabels = spots("death")
	if next(deathCells) then
		addProblem("  Death spots (x, z): " .. table.concat(topCells(deathCells), "; "))
	end
	if next(deathLabels) then
		addProblem("  Death spots: " .. table.concat(topCells(deathLabels), "; "))
	end
	local stallCells, _, stallRuns = spots("stall")
	if next(stallCells) then
		addProblem("  Stall spots (x, z): " .. table.concat(topCells(stallCells), "; "))
	end
	if roblox then
		local deaths = deathDetails(bots, unit, report.triesTracked == true)
		if #deaths > 0 then
			addProblem("  How bots died:")
			table.move(deaths, 1, #deaths, #lines + 1, lines)
		end
		local stuck = stuckDetails(bots, unit)
		if #stuck > 0 then
			addProblem("  What blocked bots:")
			table.move(stuck, 1, #stuck, #lines + 1, lines)
		end
	end
	if #stallRuns > 0 then
		local shown = {}
		for i = 1, math.min(5, #stallRuns) do
			table.insert(shown, stallRuns[i])
		end
		if #stallRuns > 5 then
			table.insert(shown, string.format("%d more", #stallRuns - 5))
		end
		addProblem("  Stalls: " .. table.concat(shown, "; "))
	end

	-- Where bots gave up: the last point of each quitter's path.
	if roblox then
		local quitCells: { [string]: number } = {}
		for _, bot in bots do
			if bot.endReason == "gave_up" then
				local path = if type(bot.path) == "table" then bot.path else {}
				local last = path[#path]
				local key = if type(last) == "table" then cellKey(last[2], last[4]) else "spot unknown"
				quitCells[key] = (quitCells[key] or 0) + 1
			end
		end
		local quits = topCells(quitCells)
		if #quits > 0 then
			addProblem("  Gave up spots (x, z): " .. table.concat(quits, "; "))
		end
	end

	-- Errors, de-duplicated: code errors, then broken files.
	local code: { string } = {}
	local files: { string } = {}
	local hidden = 0
	for _, e in allErrors(report, bots) do
		local message = tostring(e.message)
		if roblox and fromRobloxScript(message) then
			hidden += 1
		elseif isFileError(e) then
			table.insert(files, clip(shortenUrls(message), 160))
		else
			-- The same bug hit by different bots differs only in the player's name.
			table.insert(code, clip((string.gsub(message, "Players%.[%w_]+", "Players.<player>")), 160))
		end
	end
	if #code > 0 then
		local grouped, unique = errorLines(code)
		addProblem("  " .. plural(unique, "unique error") .. ":")
		for _, line in grouped do
			add(line)
		end
	end
	if #files > 0 then
		local grouped, unique = errorLines(files)
		addProblem(string.format("  Broken files: %d", unique))
		for _, line in grouped do
			add(line)
		end
	end
	if hidden > 0 then
		-- Still a problem: a developer's own fork of PlayerModule can match these names.
		addProblem(
			"  Hidden: " .. plural(hidden, "error") .. " from Roblox's own scripts (chat, camera, controls)"
		)
	end

	-- UI problems the bots saw on screen.
	for _, issue in uiList(report) do
		if type(issue) == "table" then
			local size = if type(issue.size) == "table"
				then string.format(" (%sx%s px)", whole(issue.size[1]), whole(issue.size[2]))
				else ""
			local screen = if type(issue.viewport) == "table"
				then string.format(" on a %sx%s screen", whole(issue.viewport[1]), whole(issue.viewport[2]))
				else ""
			addProblem(
				string.format(
					"  UI: %s is %s%s%s",
					clip(tostring(issue.name), 40),
					tostring(issue.issue),
					size,
					screen
				)
			)
		end
	end

	if roblox and botCount > 0 then
		add(
			"  Not tested: fighting, buying, and anything behind a button or menu. Bots only walk, jump and use prompts."
		)
	end

	if not problem then
		-- Far places may be a broken way there, so don't say all is well without a reservation.
		add(
			if #far > 0
				then "  No problems found, apart from the far-away places above."
				elseif #untried > 0 then "  No problems found, but nobody tried the places listed above."
				else "  No problems found."
		)
		if roblox then
			add("  Try more bots or a longer time limit.")
		end
	end

	return lines
end

return Summary
