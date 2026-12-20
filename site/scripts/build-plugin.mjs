// Builds the Studio plugin into public/ so the Download button serves the current version.
// Needs Rojo (`rokit install` at the repo root). Run it after any change to plugin/, then commit
// public/AIPlaytester.rbxm: the host (Vercel) has no Rojo, so the built file ships with the site.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = dirname(dirname(fileURLToPath(import.meta.url)));
const root = dirname(site);
const out = join(site, "public", "AIPlaytester.rbxm");

try {
	execFileSync("rojo", ["build", "plugin.project.json", "-o", out], { cwd: root, stdio: "inherit" });
} catch (err) {
	console.error("Could not build the plugin. Is Rojo installed? Run `rokit install` at the repo root.");
	console.error(err instanceof Error ? err.message : err);
	process.exit(1);
}
console.log(`Plugin built: ${out} (${statSync(out).size} bytes)`);
