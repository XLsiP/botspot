-- The shared summary cases (tests/shared/summary-cases.json): version 5 reports from both
-- platforms and the lines every summary must print for them. web/test/shared.test.ts runs the same
-- cases through web/src/summary.ts, so the two summaries can't drift apart.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local Summary = require("../plugin/src/Summary")

local cases = serde.decode("json", fs.readFile("tests/shared/summary-cases.json")).cases

local function hasLine(lines: { string }, expected: string): boolean
	for _, line in lines do
		if line == expected then
			return true
		end
	end
	return false
end

local suite = {}
for _, case in cases do
	suite["shared: " .. case.name] = function(t)
		local lines = Summary.build(case.report)
		for _, expected in case.has do
			if not hasLine(lines, expected) then
				error(
					string.format("no line is exactly %q. Lines:\n%s", expected, table.concat(lines, "\n")),
					0
				)
			end
		end
		for _, fragment in case.lacks do
			t.notContains(lines, fragment)
		end
	end
end
return suite
