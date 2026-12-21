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
		return nil, "Type the site's address first, e.g. http://localhost:3000"
	end
	if not (string.find(address, "^https?://[^/%s]+")) then
		return nil, "The site's address must start with http:// or https://"
	end
	address = string.gsub(address, "/+$", "")
	return address .. "/api/reports", nil
end

function Upload.checkKey(key: string): (string?, string?)
	local k = trim(key)
	if k == "" then
		return nil, "Paste your upload key first (the site's Settings > Upload keys)."
	end
	if #k ~= KEY_LENGTH or not string.find(k, "^apt_[%w_%-]+$") then
		return nil, "That doesn't look like an upload key. Keys start with apt_ and are 47 characters long."
	end
	return k, nil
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
-- exactly what was saved. Summary lines are the ones the run printed, capped to the API's limits.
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
		if type(parsed.url) == "string" then
			return true, "Uploaded: " .. parsed.url
		end
		return false, "The site said it saved the report but sent no report link. Check Reports on the site."
	end
	local message = if type(parsed.error) == "string" then parsed.error else "the site sent no error message."
	return false, string.format("Upload failed (%d): %s", statusCode, message)
end

return Upload
