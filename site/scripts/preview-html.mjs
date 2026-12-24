// Turns the prerendered landing page (.next/server/app/index.html) into one self-contained HTML file for a phone-friendly preview
// (a claude.ai artifact). Next's JS is dropped and a few lines of plain JS redo the map hover.
// Usage: npm run build && node scripts/preview-html.mjs <output.html>  (or: npm run preview-html)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(import.meta.dirname, "..", ".next");
// The map captions live in app/content.ts; read the FINDING_NOTES block as key: "text" pairs.
const content = readFileSync(join(import.meta.dirname, "..", "app", "content.ts"), "utf8");
const block = content.split("FINDING_NOTES")[1].split("};")[0];
const FINDING_NOTES_JSON = JSON.stringify(
	Object.fromEntries([...block.matchAll(/(\w+): "([^"]*)"/g)].map((m) => [m[1], m[2]])),
);
let html = readFileSync(join(out, "server", "app", "index.html"), "utf8");
const cssDir = join(out, "static", "chunks");
const css = readdirSync(cssDir, { recursive: true })
	.filter((f) => String(f).endsWith(".css"))
	.map((f) => readFileSync(join(cssDir, String(f)), "utf8"))
	.join("\n")
	// next/font's self-hosted faces point at /_next/media; use Google Fonts in the preview instead.
	.replace(/@font-face\{[^}]*\}/g, "");

// The preview is one file, so the art goes in as data URLs.
html = html.replace(/\/art\/([\w-]+\.webp)/g, (_, f) => {
	const bytes = readFileSync(join(import.meta.dirname, "..", "public", "art", f));
	return `data:image/webp;base64,${bytes.toString("base64")}`;
});

html = html
	.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
	.replace(/<link[^>]+(rel="(stylesheet|preload|modulepreload)"|as="(script|font)")[^>]*>/g, "")
	.replace(
		"</head>",
		`<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="claude:search" content="Preview of the BotSpot landing page: a Roblox Studio plugin whose bots play a game like new players. A dark page with a yellow bot logo shows a sample report beside a top-down map of the practice game; pointing at a report line lights up its spot on the map.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@300..900&family=JetBrains+Mono:wght@400;600&display=swap">
<style>:root{--font-display:"Figtree";--font-mono:"JetBrains Mono"}${css}</style></head>`,
	)
	.replace(
		"</body>",
		`<script>{
const notes=${FINDING_NOTES_JSON};
const demo=document.querySelector('.demo'),cap=document.querySelector('.map figcaption'),idle=cap.textContent;
let active=null;
function set(id){active=id;
 if(id)demo.dataset.active=id;else delete demo.dataset.active;
 document.querySelectorAll('[data-f]').forEach(el=>{const on=id&&el.dataset.f.split(' ').includes(id);
  el.classList.toggle('is-on',!!on);el.classList.toggle('is-off',!!id&&!on)});
 document.querySelectorAll('.line').forEach(b=>{const on=b.dataset.finding===id;b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',on)});
 cap.textContent=id?notes[id]:idle}
document.querySelectorAll('.line').forEach(b=>{const id=b.dataset.finding;
 b.addEventListener('mouseenter',()=>set(id));b.addEventListener('mouseleave',()=>set(null));
 b.addEventListener('focus',()=>set(id));b.addEventListener('blur',()=>set(null));
 b.addEventListener('click',()=>set(id))});
}</script></body>`,
	);

writeFileSync(process.argv[2] ?? "preview.html", html);
console.log("wrote", process.argv[2] ?? "preview.html", html.length, "bytes");
