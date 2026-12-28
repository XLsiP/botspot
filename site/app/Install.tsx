"use client";

import { Fragment, useEffect, useRef } from "react";
import { FOUND, INSTALL } from "./content";
import DownloadButton from "./DownloadButton";
import { Bot } from "./Logo";

// Drawn copies of what each step looks like (tab names from Studio's toolbar, button names from
// plugin/src/init.server.luau). Decoration only: the step's own text says the same thing.
function Tabs() {
	return (
		<div className="studio-tabs">
			{["UI", "Script", "Model", "Plugins"].map((t) => (
				<span key={t} className={t === "Plugins" ? "is-on" : undefined}>
					{t}
				</span>
			))}
		</div>
	);
}

function Pointer() {
	return (
		<svg className="pointer" viewBox="0 0 20 24">
			<path d="M2 1.5v17l4.6-4.1 2.9 6.8 3.3-1.4-2.9-6.7h6.3z" fill="#fff" stroke="#101113" strokeWidth="1.6" />
		</svg>
	);
}

function PluginFile() {
	return (
		<div className="plugin-file">
			<Bot />
			<span>BotSpot.rbxm</span>
		</div>
	);
}

export const PICTURES = [
	<PluginFile key="file" />,
	<div key="folder" className="studio">
		<div className="studio-tools">
			<span className="studio-tool is-target">
				<svg viewBox="0 0 24 20">
					<path d="M2 4a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />
				</svg>
				Roblox / Plugins
				<Pointer />
			</span>
		</div>
		<div className="folder">
			<p>Plugins</p>
			<PluginFile />
		</div>
	</div>,
	<div key="run" className="studio">
		<Tabs />
		<div className="studio-tools">
			<span className="studio-tool is-target">
				Run bots
				<Pointer />
			</span>
			<span className="studio-tool">Upload report</span>
		</div>
		<div className="studio-game">
			{["explorer", "goal", "impatient"].map((b) => (
				<span key={b} className={`runner is-${b}`}>
					<Bot />
				</span>
			))}
		</div>
		<div className="studio-output">
			<p>Output</p>
			{FOUND.flatMap((f) => f.lines).map((l, i) => (
				<code key={l} style={{ "--i": i } as React.CSSProperties}>{l}</code>
			))}
		</div>
	</div>,
];

const TITLE = "Install in two minutes";

// For each picture (its animations are in globals.css): when the next one may start, and when it's over.
const TIMES = [
	{ next: 900, end: 1400 },
	{ next: 2000, end: 2600 },
	{ next: 3500, end: 3700 },
];

// The three tiles, for the homepage and the app's Download page. That page has its own Download button above
// them, so it leaves this one out.
export function InstallSteps({ button = false }: { button?: boolean }) {
	const list = useRef<HTMLOListElement>(null);

	// Each picture acts out its step when it comes into view, and again whenever someone points at or taps
	// its tile. It resets once it's off screen. The words and the button never move. Without JavaScript,
	// or with less motion, it's just the finished picture.
	useEffect(() => {
		const el = list.current;
		if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		el.classList.add("is-ready");
		const pictures = [...el.querySelectorAll(".step-picture")];
		const endsAt = pictures.map(() => 0); // 0: hasn't played since it was last off screen
		let waiting: number[] = [];
		let timer = 0;

		function rewind(i: number) {
			for (const a of pictures[i].getAnimations({ subtree: true })) a.currentTime = 0;
		}
		function play(i: number) {
			if (performance.now() < endsAt[i]) return; // already playing: let it finish
			waiting = waiting.filter((n) => n !== i);
			rewind(i);
			pictures[i].classList.add("is-playing");
			endsAt[i] = performance.now() + TIMES[i].end;
		}
		// Scrolling plays them one at a time, in order, so there's only one thing to watch.
		function playNext() {
			timer = 0;
			const i = waiting.shift();
			if (i === undefined) return;
			play(i);
			timer = window.setTimeout(playNext, TIMES[i].next);
		}
		const seen = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					const i = pictures.indexOf(e.target);
					if (!e.isIntersecting) {
						waiting = waiting.filter((n) => n !== i);
						pictures[i].classList.remove("is-playing");
						rewind(i);
						endsAt[i] = 0;
					} else if (e.intersectionRatio >= 0.25) {
						// Steps 1 and 2 sit side by side and 2's picture is taller: bring 1 along so it goes first.
						for (let n = 0; n <= i; n++) {
							const { top, bottom } = pictures[n].getBoundingClientRect();
							const onScreen = bottom > 0 && top < window.innerHeight;
							if (onScreen && endsAt[n] === 0 && !waiting.includes(n)) waiting.push(n);
						}
					}
				}
				if (!timer) playNext();
			},
			{ threshold: [0, 0.25] },
		);
		for (const picture of pictures) seen.observe(picture);

		const stop = new AbortController();
		pictures.forEach((picture, i) => {
			const tile = picture.closest("li");
			// pointerenter fires once per visit to the tile, not as the pointer moves around inside it.
			tile?.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && play(i), { signal: stop.signal });
			tile?.addEventListener("click", () => play(i), { signal: stop.signal });
		});
		return () => {
			stop.abort();
			seen.disconnect();
			clearTimeout(timer);
		};
	}, []);

	return (
		<ol className="steps" ref={list}>
			{INSTALL.map((s, i) => (
				<li key={s.title} className="step">
					<div className="step-text">
						<span className="step-n" aria-hidden="true">
							{i + 1}
						</span>
						<h3>{s.title}</h3>
						<p>{s.body}</p>
						{s.folders?.map((f) => (
							<p key={f.on}>
								<b>{f.on}:</b> {f.how} <code className="step-path">{f.path}</code>
							</p>
						))}
						{s.after ? <p>{s.after}</p> : null}
						{button && i === 0 && <DownloadButton />}
					</div>
					<div className="step-picture" aria-hidden="true">
						{PICTURES[i]}
					</div>
				</li>
			))}
		</ol>
	);
}

export default function Install() {
	return (
		<section className="section install" id="install" aria-labelledby="install-title">
			<h2 id="install-title" aria-label={TITLE}>
				{TITLE.split(" ").map((word, i) => (
					<Fragment key={i}>
						{i > 0 && " "}
						<span className="jumpy" aria-hidden="true">
							{[...word].map((letter, n) => (
								<span key={n}>
									<span>{letter}</span>
								</span>
							))}
						</span>
					</Fragment>
				))}
			</h2>
			<p className="install-ai">
				Would you rather have your AI do it? <a href="/download">Sign in and copy one prompt</a> for Claude, ChatGPT or any
				AI app. It sets BotSpot up with you.
			</p>
			<InstallSteps button />
		</section>
	);
}
