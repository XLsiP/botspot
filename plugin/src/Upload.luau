--!strict
-- The pure half of "Upload report": checks the site address and key, reads a saved report back,
-- builds the request body and turns the site's answer into one Output line.
-- No Roblox services, so Lune can test it. The contract is docs/upload-api.md.

local Upload = {}

local KEY_LENGTH = 47 -- "apt_" + 43 base64url characters
local MAX_GAME_CHARS = 100
local MAX_SUMMARY_LINES = 300
local MAX_LINE_BYTES = 1000
local REPORT_PREFIX = "Report_"
local LOCAL_HOSTS = { localhost = true, ["127.0.0.1"] = true, ["[::1]"] = true }

export type Encode = (value: any) -> string
export type Decode = (text: string) -> any

local function trim(text: string): string
	return (string.gsub(text, "^%s+", ""):gsub("%s+$", ""))
end

-- Cuts text to at most maxBytes without splitting a UTF-8 character. The site counts characters,
-- which are never more than bytes, so a byte cap always fits the site's limit.
local function cutBytes(text: string, maxBytes: number): string
	if #text <= maxBytes then
		return text
	end
	local cut = 0
	local ok = pcall(function()
		for position, _ in utf8.codes(text) do
			if position - 1 > maxBytes then
				break
			end
			cut = position - 1
		end
	end)
	if not ok then
		return string.sub(text, 1, maxBytes)
	end
	return string.sub(text, 1, cut)
end

-- "http://localhost:3000/" -> "http://localhost:3000/api/reports"
function Upload.endpoint(site: string): (string?, string?)
	local address = trim(site)
	if address == "" then
		return nil, "Type the site's address first, e.g. https://botspothq.netlify.app"
	end
	local scheme, host = string.match(address, "^(https?)://([^/%s]+)")
	if scheme == nil or host == nil then
		return nil, "The site's address must start with http:// or https://"
	end
	-- The key travels in a header, so plain http is only for this computer.
	local hostname = string.match(host, "^%[[^%]]*%]") or string.match(host, "^[^:]+") or host
	if scheme == "http" and not LOCAL_HOSTS[string.lower(hostname)] then
		return nil,
			"Use https:// for a site that isn't on this computer (plain http would send your key unprotected)."
	end
	address = string.gsub(address, "/+$", "")
	return address .. "/api/reports", nil
end

-- Removes every space and line break (pasting often adds some), then checks the shape.
function Upload.checkKey(key: string): (string?, string?)
	local k = (string.gsub(key, "%s", ""))
	if k == "" then
		return nil, "Paste your upload key first (the site's Settings > Upload keys)."
	end
	if #k ~= KEY_LENGTH or not string.find(k, "^apt_[%w_%-]+$") then
		return nil, "That doesn't look like an upload key. Keys start with apt_ and are 47 characters long."
	end
	return k, nil
end

-- The key to fill in from the plugin file itself: only a real key, and only the first time it's seen, so
-- it never replaces a key the developer typed later.
function Upload.newSetupKey(inFile: string, lastSeen: string?): string?
	local key = Upload.checkKey(inFile)
	if key == nil or key == lastSeen then
		return nil
	end
	return key
end

-- What to tell the developer when the key from the plugin file takes the place of a different one, or nil. Shows
-- only the start of the old key, the part the site's Settings lists it by.
function Upload.replacedKeyNote(oldKey: string?, newKey: string): string?
	local old = if oldKey then Upload.checkKey(oldKey) else nil
	if old == nil or old == newKey then
		return nil
	end
	return string.format(
		"This copy of BotSpot came with a new upload key (%s...). It replaced the one saved here (%s...), so reports now go to the space the new key is for. To go back, paste your old key above.",
		string.sub(newKey, 1, 10),
		string.sub(old, 1, 10)
	)
end

-- The plugin saves each report as a ModuleScript: return [==[<raw JSON>]==]
function Upload.rawFromSource(source: string): string?
	local _, raw = string.match(source, "^return %[(=*)%[(.-)%]%1%]%s*$")
	return raw
end

-- Report names hold the local time (Report_YYYY-MM-DD_HH-mm-ss), so the largest name is the newest.
function Upload.newestReport(names: { string }): string?
	local newest: string? = nil
	for _, name in names do
		if string.sub(name, 1, #REPORT_PREFIX) == REPORT_PREFIX and (newest == nil or name > newest) then
			newest = name
		end
	end
	return newest
end

-- The raw report goes in unchanged (it was valid JSON when the run ended), so the site stores
-- exactly what was saved. Summary lines are the ones the run printed, capped to the API's limits;
-- when lines are dropped, the last line says how many, so the page never looks complete when it isn't.
function Upload.body(encode: Encode, raw: string, game: string, lines: { string }): string
	local name = trim(game)
	if name == "" then
		name = "Untitled place"
	end
	name = cutBytes(name, MAX_GAME_CHARS)

	local summary = {}
	for i = 1, math.min(#lines, MAX_SUMMARY_LINES) do
		summary[i] = cutBytes(lines[i], MAX_LINE_BYTES)
	end
	if #lines > MAX_SUMMARY_LINES then
		summary[MAX_SUMMARY_LINES] =
			string.format("... %d more lines not uploaded (see Output)", #lines - MAX_SUMMARY_LINES + 1)
	end

	return string.format(
		'{"platform":"roblox","game":%s,"summary":%s,"report":%s}',
		encode(name),
		encode(summary),
		raw
	)
end

-- Turns the site's answer into one line for Output. ok is true only for a stored report.
function Upload.describe(statusCode: number, body: string?, decode: Decode): (boolean, string)
	local ok, data = pcall(decode, body or "")
	local parsed = if ok and type(data) == "table" then data else {}
	if statusCode == 201 then
		if type(parsed.url) == "string" and string.find(parsed.url, "^https?://") then
			return true, "Uploaded: " .. parsed.url
		end
		return false, "The site said it saved the report but sent no report link. Check Reports on the site."
	end
	local message = if type(parsed.error) == "string" then parsed.error else "the site sent no error message."
	return false, string.format("Upload failed (%d): %s", statusCode, message)
end

return Upload
