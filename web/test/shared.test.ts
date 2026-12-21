// The shared summary cases (tests/shared/summary-cases.json): version 5 reports from both
// platforms and the lines every summary must print for them. tests/SharedCases.spec.luau runs the
// same cases through plugin/src/Summary.luau, so the two summaries can't drift apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "../src/summary.ts";
import type { Report } from "../src/report.ts";

type Case = { name: string; report: Report; has: string[]; lacks: string[] };
const file = new URL("../../tests/shared/summary-cases.json", import.meta.url);
const { cases } = JSON.parse(readFileSync(file, "utf8")) as { cases: Case[] };

test("the shared cases file has cases", () => assert.ok(cases.length >= 5));

for (const c of cases) {
	test(`shared: ${c.name}`, () => {
		const lines = build(c.report);
		for (const line of c.has) {
			assert.ok(lines.includes(line), `no line is exactly:\n  ${line}\ngot:\n  ${lines.join("\n  ")}`);
		}
		for (const text of c.lacks) {
			assert.ok(!lines.some((l) => l.includes(text)), `did not expect "${text}" in:\n  ${lines.join("\n  ")}`);
		}
	});
}
