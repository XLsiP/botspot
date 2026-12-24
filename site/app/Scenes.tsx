"use client";

import { useEffect, useRef, useState } from "react";
import { FOUND } from "./content";

// One full-screen, silent, looping animation per problem. The picture is the fallback: it shows until
// the video plays, and stays if the visitor asked for less motion or the browser won't autoplay.
function Scene({ scene }: { scene: (typeof FOUND)[number] }) {
	const section = useRef<HTMLElement>(null);
	const video = useRef<HTMLVideoElement>(null);
	// Set once the visitor uses the button, so scrolling doesn't undo their choice.
	const chosen = useRef<"play" | "pause" | null>(null);
	const [playing, setPlaying] = useState(false);
	const [started, setStarted] = useState(false);

	function play() {
		const v = video.current;
		if (!v) return;
		if (!v.src) {
			const tall = window.matchMedia("(max-aspect-ratio: 4/5)").matches;
			v.src = `/video/${scene.id}${tall ? "-tall" : ""}.mp4`;
		}
		// Refused autoplay (low power mode, data saver) leaves the picture and the Play button.
		v.play().catch(() => setPlaying(false));
	}

	useEffect(() => {
		const el = section.current;
		if (!el) return;
		const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
		const seen = new IntersectionObserver(
			([entry]) => {
				const v = video.current;
				if (!v) return;
				if (!entry.isIntersecting) {
					v.pause();
					if (v.src) v.currentTime = 0;
				} else if (chosen.current === "play" || (chosen.current === null && !calm.matches)) {
					play();
				}
			},
			{ threshold: 0.3 },
		);
		seen.observe(el);
		return () => seen.disconnect();
	}, []);

	return (
		<section className="scene" ref={section} aria-labelledby={`scene-${scene.id}`}>
			<picture>
				<source media="(max-aspect-ratio: 4/5)" srcSet={`/art/scene-${scene.id}-tall.webp`} />
				<img src={`/art/scene-${scene.id}.webp`} width={1600} height={900} loading="lazy" alt={scene.alt} />
			</picture>
			<video
				ref={video}
				className={started ? "is-on" : undefined}
				muted
				loop
				playsInline
				preload="none"
				aria-hidden="true"
				tabIndex={-1}
				onPlaying={() => {
					setStarted(true);
					setPlaying(true);
				}}
				onPause={() => setPlaying(false)}
			/>
			<div className="scene-text">
				<h2 id={`scene-${scene.id}`}>{scene.title}</h2>
				<p>{scene.body}</p>
				<p className="scene-lines">
					<span>In the report</span>
					{scene.lines.map((line) => (
						<code key={line}>{line}</code>
					))}
				</p>
			</div>
			<button
				type="button"
				className="scene-toggle"
				aria-label={`${playing ? "Pause" : "Play"} animation: ${scene.title}`}
				onClick={() => {
					chosen.current = playing ? "pause" : "play";
					if (playing) video.current?.pause();
					else play();
				}}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5l11 7-11 7z"} fill="currentColor" />
				</svg>
			</button>
		</section>
	);
}

export default function Scenes() {
	return (
		<div className="scenes">
			{FOUND.map((f) => (
				<Scene key={f.id} scene={f} />
			))}
		</div>
	);
}
