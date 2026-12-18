-- Unit test runner for pure Luau modules. Run from the repo root: `lune run tests/run`
-- Each tests/*.spec.luau returns { ["test name"] = function(t) ... end }.

local fs = require("@lune/fs")
local process = require("@lune/process")

local function deepEqual(a: any, b: any): boolean
	if type(a) ~= type(b) then
		return false
	end
	if type(a) ~= "table" then
		return a == b
	end
	for k, v in a do
		if not deepEqual(v, b[k]) then
			return false
		end
	end
	for k in b do
		if a[k] == nil then
			return false
		end
	end
	return true
end

local t = {}
function t.equal(actual: any, expected: any, label: string?)
	if not deepEqual(actual, expected) then
		error(
			string.format(
				"%sexpected %s, got %s",
				if label then label .. ": " else "",
				tostring(expected),
				tostring(actual)
			),
			2
		)
	end
end
function t.truthy(value: any, label: string?)
	if not value then
		error((label or "expected a truthy value"), 2)
	end
end
function t.contains(lines: { string }, fragment: string)
	for _, line in lines do
		if string.find(line, fragment, 1, true) then
			return
		end
	end
	error(string.format("no line contains %q. Lines:\n%s", fragment, table.concat(lines, "\n")), 2)
end
function t.notContains(lines: { string }, fragment: string)
	for _, line in lines do
		if string.find(line, fragment, 1, true) then
			error(string.format("a line contains %q: %s", fragment, line), 2)
		end
	end
end

local passed, failed = 0, 0
local files = fs.readDir("tests")
table.sort(files)
for _, file in files do
	if string.sub(file, -10) == ".spec.luau" then
		local suite = require("./" .. string.sub(file, 1, -6))
		local names = {}
		for name in suite do
			table.insert(names, name)
		end
		table.sort(names)
		for _, name in names do
			local ok, err = pcall(suite[name], t)
			if ok then
				passed += 1
			else
				failed += 1
				print(string.format("FAIL %s > %s\n  %s", file, name, tostring(err)))
			end
		end
	end
end

print(string.format("%d passed, %d failed", passed, failed))
process.exit(if failed == 0 then 0 else 1)
