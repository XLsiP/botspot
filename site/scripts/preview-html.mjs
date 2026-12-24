// Turns the prerendered landing page (.next/server/app/index.html) into one self-contained HTML file for a phone-friendly preview
// (a claude.ai artifact). Next's JS is dropped and a few lines of plain JS switch the pictures.
// Usage: npm run build && node scripts/preview-html.mjs <output.html>  (or: npm run preview-html)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(import.meta.dirname, "..", ".next");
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
<meta name="claude:search" content="Preview of the BotSpot landing page: a Roblox Studio plugin whose bots play a game like new players. A dark page with a yellow bot logo shows 3D pictures of bots running into problems in a game, with a button for each problem and the report line it came from.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@300..900&family=JetBrains+Mono:wght@400;600&display=swap">
<style>:root{--font-display:"Figtree";--font-mono:"JetBrains Mono"}${css}</style></head>`,
	)
	.replace(
		"</body>",
		`<script>{
const pics=document.querySelectorAll('.found-stage figure'),btns=document.querySelectorAll('.found-list button');
btns.forEach((b,n)=>b.addEventListener('click',()=>{
 btns.forEach((x,i)=>x.setAttribute('aria-pressed',i===n));
 pics.forEach((p,i)=>{p.classList.toggle('is-on',i===n);p.setAttribute('aria-hidden',i!==n)})}));
}</script></body>`,
	);

writeFileSync(process.argv[2] ?? "preview.html", html);
console.log("wrote", process.argv[2] ?? "preview.html", html.length, "bytes");
