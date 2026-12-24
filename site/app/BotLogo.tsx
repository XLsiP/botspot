"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Bot } from "./Logo";

const LETTERS = [..."BotSpot"];
// How far the bot has to rise, in em, for its feet to touch the top of each letter.
const LIFT = [0.86, 0.68, 0.82, 0.86, 0.68, 0.68, 0.82];
const HOP_MS = 105;
const SPRING = "cubic-bezier(0.3, 1.4, 0.5, 1)";

// Set when a click leaves for another page, so the bot on that page finishes the trick.
let arriving = false;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Every keyframe uses the same list of steps, or the browser can't tween a full turn. The bot squashes
// from its feet but turns around its middle (it's 0.95em tall).
const pose = (x: number, y: number, turn: number, sx = 1, sy = 1) =>
	`translate(${x}px, ${y}px) translateY(-0.475em) rotate(${turn}deg) translateY(0.475em) scale(${sx}, ${sy})`;
const done = (a: Animation) => a.finished.catch(() => {});

type Parts = { bot: HTMLElement; eyes: SVGGElement; letters: HTMLElement[]; em: number };

function blink({ eyes }: Parts, times = 1) {
	for (const eye of eyes.children) {
		eye.animate([{ scale: "1 1" }, { scale: "1 0.08" }, { scale: "1 1" }], { duration: 170, iterations: times });
	}
}

function shake({ letters }: Parts, delay: number) {
	letters.forEach((l, i) => {
		l.animate(
			[
				{ translate: "0 0" },
				{ translate: "0 -0.32em", rotate: `${i % 2 ? 7 : -7}deg`, easing: "ease-in" },
				{ translate: "0 0" },
			],
			{ duration: 300, delay: delay + i * 32, easing: "ease-out" },
		);
	});
}

// Letters shoot out of the bot one at a time, like it's typing its own name.
async function type(p: Parts) {
	const step = 60;
	p.bot.animate([{ rotate: "0deg" }, { rotate: "9deg", scale: "1.08 0.92" }, { rotate: "0deg" }], {
		duration: step * 2,
		iterations: Math.ceil(p.letters.length / 2),
	});
	await Promise.all(
		p.letters.map((l, i) => {
			l.style.opacity = "1";
			return done(
				l.animate(
					[
						{ opacity: 0, translate: `${-l.offsetLeft}px 0`, scale: "0.2", rotate: "-50deg" },
						{ opacity: 1, translate: "0 0", scale: "1", rotate: "0deg" },
					],
					{ duration: 380, delay: i * step, easing: SPRING, fill: "backwards" },
				),
			);
		}),
	);
	blink(p, 2);
}

// The bot plays its own name like a level: it hops across the letters, each one drops when it lands,
// then it flips back to the start.
async function play(p: Parts) {
	const { bot, letters, em } = p;
	const home = bot.offsetLeft + bot.offsetWidth / 2;
	const frames: Keyframe[] = [{ transform: pose(0, 0, 0), easing: "ease-out" }];
	let x = 0;
	let y = 0;
	letters.forEach((l, i) => {
		const nx = l.offsetLeft + l.offsetWidth / 2 - home;
		const ny = -LIFT[i] * em;
		frames.push({
			transform: pose((x + nx) / 2, Math.min(y, ny) - 5, 8, 0.64, 0.72),
			easing: "ease-in",
		});
		frames.push({ transform: pose(nx, ny, 0, 0.76, 0.58), easing: "ease-out" });
		x = nx;
		y = ny;
	});
	const hops = letters.length * HOP_MS;
	const total = hops + 520;
	frames.forEach((f, i) => {
		f.offset = ((i / 2) * HOP_MS) / total;
	});
	frames.push(
		{ transform: pose(x / 2, -16, -190, 0.72, 0.72), offset: (hops + 230) / total, easing: "ease-in" },
		{ transform: pose(0, 0, -360, 1.2, 0.72), offset: (hops + 400) / total, easing: "ease-out" },
		{ transform: pose(0, 0, -360), offset: 1 },
	);
	letters.forEach((l, i) => {
		l.animate(
			[
				{ opacity: 1, scale: "1 1", translate: "0 0", rotate: "0deg" },
				{ opacity: 1, scale: "1.15 0.6", translate: "0 0.1em", rotate: "0deg", offset: 0.25, easing: "ease-in" },
				{ opacity: 0, scale: "0.8", translate: "0 1.3em", rotate: `${i % 2 ? 50 : -50}deg` },
			],
			{ duration: 340, delay: (i + 1) * HOP_MS, fill: "both" },
		);
	});
	bot.classList.add("has-legs");
	await done(bot.animate(frames, { duration: total }));
	bot.classList.remove("has-legs");
	for (const l of letters) {
		l.style.opacity = "0";
		for (const a of l.getAnimations()) a.cancel();
	}
	blink(p, 2);
}

// One per click, in turn.
const TRICKS: ((p: Parts, open: boolean) => Promise<unknown>)[] = [
	// Backflip. The landing knocks the letters into the air.
	async (p, open) => {
		p.bot.classList.add("has-legs");
		if (open) shake(p, 560);
		await done(
			p.bot.animate(
				[
					{ transform: pose(0, 0, 0), easing: "ease-out" },
					{ transform: pose(0, 0, 0, 1.25, 0.6), offset: 0.18, easing: "cubic-bezier(0.2, 0.8, 0.4, 1)" },
					{ transform: pose(0, -13, -200, 0.86, 0.94), offset: 0.48, easing: "ease-in" },
					{ transform: pose(0, 0, -360, 1.3, 0.62), offset: 0.74, easing: "ease-out" },
					{ transform: pose(0, -4, -360, 0.95, 1.08), offset: 0.87, easing: "ease-in" },
					{ transform: pose(0, 0, -360) },
				],
				{ duration: 800 },
			),
		);
		p.bot.classList.remove("has-legs");
		blink(p, 2);
	},
	// Dizzy: the eyes roll around while the head wobbles.
	async (p) => {
		p.eyes.animate(
			Array.from({ length: 13 }, (_, i) => ({
				translate: `${Math.round(Math.sin((i * Math.PI) / 3) * 70) / 10}px ${Math.round(-Math.cos((i * Math.PI) / 3) * 70) / 10}px`,
			})),
			{ duration: 800 },
		);
		await done(
			p.bot.animate(
				[0, -18, 16, -13, 10, -6, 0].map((d) => ({ transform: `rotate(${d}deg)`, easing: "ease-in-out" })),
				{ duration: 850 },
			),
		);
		blink(p, 2);
	},
	// Reboot: powers down, jolts awake and types its name again.
	async (p, open) => {
		for (const eye of p.eyes.children) {
			eye.animate([{ scale: "1 1" }, { scale: "1 0.08", offset: 0.2 }, { scale: "1 0.08", offset: 0.85 }, { scale: "1 1" }], 700);
		}
		if (open) for (const l of p.letters) l.style.opacity = "0";
		await done(
			p.bot.animate(
				[
					{ transform: "none", opacity: 1 },
					{ transform: "translateY(2px) rotate(-10deg) scale(1.08, 0.86)", opacity: 0.4, offset: 0.25 },
					{ transform: "translateY(2px) rotate(-10deg) scale(1.08, 0.86)", opacity: 0.4, offset: 0.7, easing: "ease-out" },
					{ transform: "translateY(-7px) scale(0.9, 1.15)", opacity: 1, offset: 0.85, easing: "ease-in" },
					{ transform: "none", opacity: 1 },
				],
				{ duration: 700 },
			),
		);
		if (open) await type(p);
	},
];

// The logo as a link. `lively` (the homepage's bar) adds the scroll animation and eyes that follow the
// pointer. Everything moves with transforms and opacity, so the page never re-lays out, and nothing
// moves at all when the visitor asked for less motion.
export default function BotLogo({ href, label, lively = false }: { href: string; label: string; lively?: boolean }) {
	const path = usePathname();
	const root = useRef<HTMLSpanElement>(null);
	const trick = useRef<() => void>(() => {});

	useEffect(() => {
		const el = root.current;
		const bot = el?.querySelector<HTMLElement>(".bot");
		const eyes = el?.querySelector<SVGGElement>(".bot-eyes");
		if (!el || !bot || !eyes) return;
		const parts: Parts = {
			bot,
			eyes,
			letters: [...el.querySelectorAll<HTMLElement>(".bot-letter")],
			em: parseFloat(getComputedStyle(el).fontSize),
		};
		let busy = false;
		let alive = true;
		let open = true; // is the name showing?
		let wantOpen = true;
		let queued = false;
		let next = 0;
		let resting = 0;

		function stand() {
			clearTimeout(resting);
			bot?.classList.remove("has-legs");
			bot?.style.removeProperty("--stride");
			if (eyes) eyes.style.translate = "";
		}

		// One animation at a time. When it ends, catch up with whatever the page asked for meanwhile.
		async function run() {
			if (busy) return;
			if (!queued && open === wantOpen) return;
			busy = true;
			stand();
			while (alive && (queued || open !== wantOpen)) {
				if (queued) {
					queued = false;
					await TRICKS[next++ % TRICKS.length](parts, open);
				} else if (wantOpen) {
					open = true;
					await type(parts);
				} else {
					open = false;
					await play(parts);
				}
			}
			busy = false;
		}
		trick.current = () => {
			if (calm()) return;
			queued = true;
			void run();
		};
		if (arriving) {
			arriving = false;
			trick.current();
		}
		if (!lively) {
			return () => {
				alive = false;
			};
		}

		let turn = window.scrollY; // where the scroll last changed direction
		let last = turn;
		function onScroll() {
			const y = window.scrollY;
			if (y > last !== last > turn) turn = last;
			last = y;
			if (calm()) {
				wantOpen = true;
			} else if (y < 80) {
				wantOpen = true;
			} else if (Math.abs(y - turn) > 120) {
				wantOpen = y < turn;
			}
			void run();

			// With the name gone, the bot jogs on the spot for as long as the page moves.
			if (busy || open || !bot || !eyes) return;
			clearTimeout(resting);
			const stride = Math.sin(y / 28);
			bot.classList.add("has-legs");
			bot.style.setProperty("--stride", stride.toFixed(2));
			eyes.style.translate = "0 6px";
			resting = window.setTimeout(stand, 160);
		}
		function onPointer(e: PointerEvent) {
			if (e.pointerType !== "mouse" || !bot || !eyes || calm()) return;
			const r = bot.getBoundingClientRect();
			const dx = e.clientX - r.left - r.width / 2;
			const dy = e.clientY - r.top - r.height / 2;
			const far = Math.max(40, Math.hypot(dx, dy));
			eyes.style.translate = `${((dx / far) * 6 - 2).toFixed(1)}px ${((dy / far) * 6).toFixed(1)}px`;
		}
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("pointermove", onPointer, { passive: true });
		return () => {
			alive = false;
			clearTimeout(resting);
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("pointermove", onPointer);
		};
	}, [lively]);

	return (
		<Link
			href={href}
			aria-label={label}
			onClick={(e) => {
				if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
				if (path === href) {
					// Already here: go back to the top without a page change, so the trick plays out.
					e.preventDefault();
					trick.current();
					if (window.location.hash) window.history.replaceState(window.history.state, "", href);
					window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
				} else {
					arriving = true;
				}
			}}
		>
			<span className="wordmark bot-logo" ref={root}>
				<span className="bot">
					<Bot />
				</span>
				<span className="bot-name">
					{LETTERS.map((l, i) => (
						<span key={i} className="bot-letter">
							{l}
						</span>
					))}
				</span>
			</span>
		</Link>
	);
}
