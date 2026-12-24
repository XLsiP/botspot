"use client";

import { useEffect, useRef } from "react";
import { DOWNLOAD_URL, FOUND, INSTALL } from "./content";
import { Bot } from "./Logo";

// Drawn copies of what each step looks like in Studio (tab names from Studio's toolbar, button names
// from plugin/src/init.server.luau). Decoration only: the step's own text says the same thing.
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

const PICTURES = [
	<PluginFile key="file" />,
	<div key="folder" className="studio">
		<Tabs />
		<div className="studio-tools">
			<span className="studio-tool is-target">
				<svg viewBox="0 0 24 20">
					<path d="M2 4a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />
				</svg>
				Plugins Folder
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

// How long each picture needs before the next may start (its animations are in globals.css).
const STEP_MS = [900, 2000, 3500];

export default function Install() {
	const list = useRef<HTMLOListElement>(null);

	// Each picture acts out its step once, when it comes into view, and ends as the still picture. The
	// words and the button never move. Without JavaScript, or with less motion, it's just the picture.
	useEffect(() => {
		const el = list.current;
		if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		el.classList.add("is-ready");
		// One at a time, in the order they were seen, so there's only ever one thing to watch.
		const pictures: Element[] = [...el.querySelectorAll(".step-picture")];
		const queued = new Set<Element>();
		const waiting: Element[] = [];
		let timer = 0;
		function playNext() {
			timer = 0;
			const picture = waiting.shift();
			if (!picture) return;
			picture.classList.add("is-playing");
			timer = window.setTimeout(playNext, STEP_MS[pictures.indexOf(picture)]);
		}
		const seen = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					// Steps 1 and 2 sit side by side and 2's picture is taller: bring 1 along so it goes first.
					for (const picture of pictures.slice(0, pictures.indexOf(e.target) + 1)) {
						const { top, bottom } = picture.getBoundingClientRect();
						if (queued.has(picture) || (picture !== e.target && (bottom < 0 || top > window.innerHeight))) continue;
						queued.add(picture);
						waiting.push(picture);
						seen.unobserve(picture);
					}
				}
				if (!timer) playNext();
			},
			{ threshold: 0.25 },
		);
		for (const picture of pictures) seen.observe(picture);
		return () => {
			seen.disconnect();
			clearTimeout(timer);
		};
	}, []);

	return (
		<section className="section install" id="install" aria-labelledby="install-title">
			<h2 id="install-title">Install in two minutes</h2>
			<ol className="steps" ref={list}>
				{INSTALL.map((s, i) => (
					<li key={s.title} className="step">
						<div className="step-text">
							<span className="step-n" aria-hidden="true">
								{i + 1}
							</span>
							<h3>{s.title}</h3>
							<p>{s.body}</p>
							{i === 0 && (
								<a className="button" href={DOWNLOAD_URL} download>
									Download the plugin
								</a>
							)}
						</div>
						<div className="step-picture" aria-hidden="true">
							{PICTURES[i]}
						</div>
					</li>
				))}
			</ol>
		</section>
	);
}
