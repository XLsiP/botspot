#!/usr/bin/env node
// ai-playtester-web <folder-or-url> [options]
// Plays your browser game with bots and prints a summary. The raw report stays on this computer
// unless you pass --upload.

import { mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { Persona } from "./report.ts";
import { run } from "./runner.ts";
import { allowedUrl, serveFolder, type LocalServer } from "./server.ts";
import { build } from "./summary.ts";
import { checkKey, defaultGameName, endpoint, uploadBody, uploadReport } from "./upload.ts";

const PERSONAS: Persona[] = ["goal_seeker", "explorer", "impatient"];
/** Until the live site exists; `npm run dev` or `npm run mock-upload` in site/ listen here. */
const DEFAULT_SITE = "http://localhost:3000";
/** Alex's cap: a whole run never takes more than 10 minutes. */
const MAX_TOTAL_SECONDS = 600;

const HELP = `Usage: ai-playtester-web <folder-or-url> [options]

  <folder>                 a folder with index.html (served on 127.0.0.1 for this run only)
  <url>                    http://localhost:PORT/... (your dev server)

Options:
  --time <s>               seconds per persona (default 60)
  --stall <s>              seconds with nothing new before "stuck" (default 15)
  --personas a,b           any of goal_seeker, explorer, impatient (default all three)
  --headed                 show the browser window (hidden by default)
  --seed <n>               replay the same bot choices (default 1)
  --out <dir>              where to save the raw report (default ./playtester-reports)
  --i-own-this-game        allow a URL that isn't on this computer (only for games you own)

Upload (off unless you ask):
  --upload                 send the report to your account after the run; key from PLAYTESTER_KEY
  --site <url>             where to send it (default PLAYTESTER_SITE, else ${DEFAULT_SITE})
  --game <name>            name that groups the history (default the folder name or the URL's host)
`;

function fail(message: string): never {
	console.error(`[AI Playtester] ${message}`);
	process.exit(2);
}

function parse(argv: string[]) {
	const opts = {
		target: "",
		time: 60,
		stall: 15,
		personas: PERSONAS,
		headed: false,
		seed: 1,
		out: "playtester-reports",
		own: false,
		upload: false,
		site: process.env.PLAYTESTER_SITE || DEFAULT_SITE,
		game: "",
	};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		const value = () => argv[++i] ?? fail(`${a} needs a value`);
		const num = (min: number, max: number) => {
			const n = Number(value());
			if (!Number.isFinite(n) || n < min || n > max) fail(`${a} must be a number from ${min} to ${max}`);
			return n;
		};
		if (a === "-h" || a === "--help") {
			console.log(HELP);
			process.exit(0);
		} else if (a === "--time") opts.time = num(10, MAX_TOTAL_SECONDS);
		else if (a === "--stall") opts.stall = num(3, 120);
		else if (a === "--seed") opts.seed = num(0, 2 ** 31);
		else if (a === "--headed") opts.headed = true;
		else if (a === "--out") opts.out = value();
		else if (a === "--i-own-this-game") opts.own = true;
		else if (a === "--upload") opts.upload = true;
		else if (a === "--site") opts.site = value();
		else if (a === "--game") opts.game = value();
		else if (a === "--personas") {
			const list = value().split(",").map((s) => s.trim());
			for (const p of list) if (!PERSONAS.includes(p as Persona)) fail(`unknown persona: ${p}`);
			opts.personas = list as Persona[];
		} else if (a.startsWith("-")) fail(`unknown option ${a}\n\n${HELP}`);
		else if (!opts.target) opts.target = a;
		else fail(`only one game at a time (got ${opts.target} and ${a})`);
	}
	if (!opts.target) fail(`which game?\n\n${HELP}`);
	if (opts.time * opts.personas.length > MAX_TOTAL_SECONDS) {
		opts.time = Math.floor(MAX_TOTAL_SECONDS / opts.personas.length);
		console.log(`[AI Playtester] Capped at ${opts.time} s per persona so the run stays under 10 minutes.`);
	}
	return opts;
}

async function main(): Promise<void> {
	const opts = parse(process.argv.slice(2));

	// Check the upload settings before playing, so a typo doesn't cost a whole run.
	let upload: { url: string; key: string } | null = null;
	if (opts.upload) {
		const target = endpoint(opts.site);
		if (!target.ok) fail(target.error);
		const key = checkKey(process.env.PLAYTESTER_KEY);
		if (!key.ok) fail(key.error);
		upload = { url: target.url, key: key.key };
	}

	let server: LocalServer | null = null;
	let url: string;
	const isFolder = await stat(opts.target).then((s) => s.isDirectory(), () => false);
	if (isFolder) {
		const index = await stat(join(opts.target, "index.html")).catch(() => null);
		if (!index) fail(`${opts.target} has no index.html. Point at your game's build folder (e.g. dist/ or build/web/).`);
		server = await serveFolder(resolve(opts.target));
		url = server.url;
	} else {
		const check = allowedUrl(opts.target, opts.own);
		if (!check.ok) fail(check.reason);
		url = check.url.href;
	}

	console.log(
		`[AI Playtester] Playing ${url} as ${opts.personas.join(", ")} (${opts.time} s each, browser ${opts.headed ? "shown" : "hidden"})`,
	);
	let report;
	try {
		report = await run({
			url,
			personas: opts.personas,
			secondsPerPersona: opts.time,
			stallSeconds: opts.stall,
			headed: opts.headed,
			seed: opts.seed,
			log: (l) => console.log(l),
		});
	} finally {
		await server?.close();
	}

	await mkdir(opts.out, { recursive: true });
	const file = join(opts.out, `web-${report.startedAt.replace(/[:.]/g, "-")}.json`);
	await writeFile(file, JSON.stringify(report, null, "\t"));

	const lines = build(report);
	console.log("");
	for (const line of lines) console.log(line);
	console.log(`\n[AI Playtester] Raw report: ${file}`);

	if (upload) {
		const game = opts.game || defaultGameName(opts.target, isFolder);
		const result = await uploadReport({ ...upload, body: uploadBody(report, lines, game) });
		if (result.ok) console.log(`[AI Playtester] ${result.message}`);
		else console.error(`[AI Playtester] ${result.message} The report is still saved in ${file}.`);
		if (!result.ok) process.exitCode = 1;
	}
	if (report.aborted) process.exit(1);
}

main().catch((e) => {
	console.error(`[AI Playtester] Run failed: ${e instanceof Error ? e.stack : String(e)}`);
	process.exit(1);
});
