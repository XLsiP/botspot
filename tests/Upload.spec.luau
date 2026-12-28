-- Upload.luau: the pure half of the plugin's "Upload report" button.
local serde = require("@lune/serde")
local Upload = require("../plugin/src/Upload")

local KEY = "apt_" .. string.rep("a", 40) .. "b-_"

local function encode(value: any): string
	return serde.encode("json", value)
end

local function decode(text: string): any
	return serde.decode("json", text)
end

return {
	["replacing a different saved key says so, showing only the start of each"] = function(t)
		local old = "apt_" .. string.rep("z", 43)
		local note = Upload.replacedKeyNote(old, KEY)
		t.truthy(note and string.find(note, "apt_zzzzzz...", 1, true), "names the old key")
		t.truthy(note and string.find(note, "apt_aaaaaa...", 1, true), "names the new key")
		t.equal(note and string.find(note, old, 1, true), nil)
		t.equal(Upload.replacedKeyNote(KEY, KEY), nil)
		t.equal(Upload.replacedKeyNote(nil, KEY), nil)
		t.equal(Upload.replacedKeyNote("", KEY), nil)
	end,

	["a key that came with the plugin is used once, and the unfilled text never"] = function(t)
		t.equal(Upload.newSetupKey(KEY, nil), KEY)
		t.equal(Upload.newSetupKey(KEY, "apt_older"), KEY)
		t.equal(Upload.newSetupKey(KEY, KEY), nil)
		t.equal(Upload.newSetupKey("@@BOTSPOT_SETUP_KEY@@", nil), nil)
		t.equal(Upload.newSetupKey("", nil), nil)
	end,

	["endpoint adds /api/reports and drops a trailing slash"] = function(t)
		t.equal(Upload.endpoint("http://localhost:3000/"), "http://localhost:3000/api/reports")
		t.equal(Upload.endpoint("  https://botspot.gg  "), "https://botspot.gg/api/reports")
		t.equal(Upload.endpoint("http://127.0.0.1:3001"), "http://127.0.0.1:3001/api/reports")
		t.equal(Upload.endpoint("http://[::1]:3000"), "http://[::1]:3000/api/reports")
	end,

	["endpoint refuses plain http for a site that isn't on this computer"] = function(t)
		local url, err = Upload.endpoint("http://botspot.gg")
		t.equal(url, nil)
		t.truthy(err and string.find(err, "https://", 1, true), "error asks for https")
		t.equal((Upload.endpoint("http://localhost.evil.com")), nil)
	end,

	["endpoint refuses an address without http or https"] = function(t)
		local url, err = Upload.endpoint("botspot.gg")
		t.equal(url, nil)
		t.truthy(err and string.find(err, "http", 1, true), "error mentions http")
		local none, emptyErr = Upload.endpoint("   ")
		t.equal(none, nil)
		t.truthy(emptyErr, "empty address has an error")
	end,

	["checkKey accepts apt_ plus 43 characters, without pasted spaces"] = function(t)
		t.equal(Upload.checkKey("  " .. KEY .. "\n"), KEY)
		t.equal(Upload.checkKey(string.sub(KEY, 1, 10) .. " " .. string.sub(KEY, 11)), KEY)
	end,

	["checkKey refuses empty, short and odd keys"] = function(t)
		local k1, e1 = Upload.checkKey("")
		t.equal(k1, nil)
		t.truthy(e1 and string.find(e1, "Paste your upload key", 1, true), "empty key message")
		t.equal((Upload.checkKey("apt_short")), nil)
		t.equal((Upload.checkKey("xyz_" .. string.rep("a", 43))), nil)
		t.equal((Upload.checkKey("apt_" .. string.rep("a", 42) .. "!")), nil)
	end,

	["rawFromSource reads back a saved report at any bracket level"] = function(t)
		t.equal(Upload.rawFromSource('return [==[{"version":4}]==]\n'), '{"version":4}')
		t.equal(Upload.rawFromSource('return [===[{"a":"]==]"}]===]\n'), '{"a":"]==]"}')
		t.equal(Upload.rawFromSource("print('not a report')"), nil)
	end,

	["newestReport picks the latest Report_ name and ignores others"] = function(t)
		t.equal(
			Upload.newestReport({
				"Report_2026-12-20_09-00-00",
				"Notes",
				"Report_2026-12-21_08-30-00",
				"Report_2026-12-21_08-29-59",
			}),
			"Report_2026-12-21_08-30-00"
		)
		t.equal(Upload.newestReport({ "Notes" }), nil)
		t.equal(Upload.newestReport({}), nil)
	end,

	["body keeps the raw report exactly and the summary lines as printed"] = function(t)
		local raw = '{"version":4,"bots":[],"extra":{}}'
		local lines = { "[BotSpot] 1 bot, 60 s", "  Never reached: Chest @ 0,89" }
		local body = Upload.body(encode, raw, "Obby Tycoon", lines)
		t.truthy(string.find(body, '"report":' .. raw, 1, true), "raw report is embedded unchanged")
		local parsed = decode(body)
		t.equal(parsed.platform, "roblox")
		t.equal(parsed.game, "Obby Tycoon")
		t.equal(parsed.summary, lines)
		t.equal(parsed.report.version, 4)
	end,

	["body names an unnamed place and trims long names to 100 characters"] = function(t)
		t.equal(decode(Upload.body(encode, "{}", "   ", { "x" })).game, "Untitled place")
		t.equal(#decode(Upload.body(encode, "{}", string.rep("g", 150), { "x" })).game, 100)
	end,

	["body caps the summary at 300 lines of 1000 characters without breaking UTF-8"] = function(t)
		local lines = {}
		for i = 1, 305 do
			lines[i] = "line " .. i
		end
		lines[1] = string.rep("é", 700) -- 1400 bytes
		local summary = decode(Upload.body(encode, "{}", "G", lines)).summary
		t.equal(#summary, 300)
		t.truthy(#summary[1] <= 1000, "first line fits in 1000 bytes")
		t.truthy(utf8.len(summary[1]) ~= nil, "first line is still valid UTF-8")
		t.equal(summary[299], "line 299")
		t.equal(summary[300], "... 6 more lines not uploaded (see Output)")
	end,

	["describe returns the report link on 201"] = function(t)
		local ok, message =
			Upload.describe(201, '{"id":"1","url":"http://localhost:3000/w/local/reports/1"}', decode)
		t.equal(ok, true)
		t.equal(message, "Uploaded: http://localhost:3000/w/local/reports/1")
	end,

	["describe passes the site's error sentence through"] = function(t)
		local ok, message =
			Upload.describe(402, '{"error":"Uploading reports needs the Pro or Studio plan."}', decode)
		t.equal(ok, false)
		t.equal(message, "Upload failed (402): Uploading reports needs the Pro or Studio plan.")
	end,

	["describe still says something when the body isn't JSON"] = function(t)
		local ok, message = Upload.describe(502, "<html>Bad gateway</html>", decode)
		t.equal(ok, false)
		t.equal(message, "Upload failed (502): the site sent no error message.")
		local ok201, message201 = Upload.describe(201, "not json", decode)
		t.equal(ok201, false)
		t.truthy(string.find(message201, "no report link", 1, true), "201 without a url is not a success")
		t.equal((Upload.describe(201, '{"url":""}', decode)), false)
	end,
}
