// Builds the Studio plugin into public/ so the Download button serves the current version.
// Needs Rojo (`rokit install` at the repo root). Run it after any change to plugin/, then commit
// public/BotSpot.rbxm and lib/setupPlugin.json (the same plugin as text, which GET /api/plugin puts a key in): the host (Vercel) has no Rojo, so the built file ships with the site.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = dirname(dirname(fileURLToPath(import.meta.url)));
const root = dirname(site);
const out = join(site, "public", "BotSpot.rbxm");

try {
	execFileSync("rojo", ["build", "plugin.project.json", "-o", out], { cwd: root, stdio: "inherit" });
	const xml = join(site, "BotSpot.rbxmx");
	execFileSync("rojo", ["build", "plugin.project.json", "-o", xml], { cwd: root, stdio: "inherit" });
	writeFileSync(join(site, "lib", "setupPlugin.json"), `${JSON.stringify({ rbxmx: readFileSync(xml, "utf8") })}\n`);
	rmSync(xml);
} catch (err) {
	console.error("Could not build the plugin. Is Rojo installed? Run `rokit install` at the repo root.");
	console.error(err instanceof Error ? err.message : err);
	process.exit(1);
}
console.log(`Plugin built: ${out} (${statSync(out).size} bytes)`);
