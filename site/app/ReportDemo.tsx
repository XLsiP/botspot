"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { Wordmark } from "./Logo";
import { FINDING_NOTES, REPORT, type FindingId } from "./content";

// World (x, z) in studs -> map units. The practice game's ground is 120 x 120 around the spawn,
// with the lava and bonus island past z = 60 (see testgame/src/ServerScriptService/Game.server.luau).
const X0 = 64;
const Z0 = 64;
const p = (x: number, z: number) => `${x + X0},${z + Z0}`;
const path = (pts: [number, number][]) => "M" + pts.map(([x, z]) => p(x, z)).join(" L");

const COINS: [number, number][] = [0, 1, 2, 3, 4].map((i) => {
	const a = (i / 5) * Math.PI * 2;
	return [Math.round(Math.cos(a) * 22), Math.round(Math.sin(a) * 22)];
});

const DEATHS: [number, number][] = [
	[2, 66],
	[7, 70],
	[11, 73],
	[5, 75],
];

function Cross({ x, z, size = 2.2 }: { x: number; z: number; size?: number }) {
	const cx = x + X0;
	const cy = z + Z0;
	return (
		<path
			d={`M${cx - size},${cy - size} L${cx + size},${cy + size} M${cx + size},${cy - size} L${cx - size},${cy + size}`}
		/>
	);
}

export default function ReportDemo() {
	const [active, setActive] = useState<FindingId | null>(null);
	const on = (id: FindingId) => (active === id ? "is-on" : active ? "is-off" : "");

	return (
		<div className="demo window" data-active={active ?? undefined}>
			{/* A picture of the app's sidebar, not a working menu. */}
			<div className="side" aria-hidden="true">
				<Wordmark />
				<div className="side-group">
					<span className="side-item is-current">
						<Icon name="reports" />
						Reports
					</span>
					<span className="side-item">
						<Icon name="settings" />
						Settings
					</span>
				</div>
				<div className="side-group">
					<span className="side-label">Games</span>
					<span className="side-item">
						<Icon name="game" />
						Practice game
					</span>
				</div>
			</div>
			<div className="panel">
				<p className="bar">
					Reports <span className="crumb-sep">/</span> <strong>Practice game</strong>
				</p>
				<div className="demo-body">
			<div className="output" aria-label="Report printed in Studio's Output window">
				<div className="output-bar">Output</div>
				<ul>
					{REPORT.map((line, i) => {
						const style = { paddingInlineStart: `${(line.indent ?? 0) * 2}ch` };
						if (!line.finding) {
							return (
								<li key={i} className={line.dim ? "dim" : undefined} style={style}>
									{line.text}
								</li>
							);
						}
						const id = line.finding;
						return (
							<li key={i} style={style}>
								<button
									type="button"
									className={active === id ? "line is-on" : "line"}
									data-finding={id}
									aria-pressed={active === id}
									onMouseEnter={() => setActive(id)}
									onMouseLeave={() => setActive(null)}
									onFocus={() => setActive(id)}
									onBlur={() => setActive(null)}
									onClick={() => setActive(id)}
								>
									{line.text}
								</button>
							</li>
						);
					})}
				</ul>
			</div>
				</div>
			</div>
			<figure className="map">
				<p className="map-title">Where it happened</p>
				<svg viewBox="0 0 128 164" role="img" aria-labelledby="map-svg-title">
					<title id="map-svg-title">
						Top-down map of the practice game: spawn in the middle, coins around it, a guide, a
						reward crate, a shop hut, and a lava strip before a small bonus island with a chest.
					</title>
					<rect className="ground" x="4" y="4" width="120" height="120" rx="3" />
					<rect className={`lava ${on("death")} ${on("gaveup")}`} data-f="death gaveup" x="4" y="124" width="120" height="18" />
					<rect className={`island ${on("chest")}`} data-f="chest" x="56" y="142" width="16" height="16" rx="1.5" />

					<g className={`route ${on("coins")} ${on("shop")}`} data-f="coins shop">
						<path d={path([[0, 0], [22, 0], [30, -20], [46, -30], [44, -46], [35, -46], [35, -38]])} />
					</g>
					<g className={`route ${on("error")}`} data-f="error">
						<path d={path([[0, 0], [-14, 8], [-25, 10], [-30, -10], [-30, -22]])} />
					</g>
					<g className={`route ${on("death")} ${on("gaveup")} ${on("chest")}`} data-f="death gaveup chest">
						<path d={path([[0, 0], [4, 30], [5, 58], [8, 66]])} />
					</g>

					<rect className="spawn" x={X0 - 4} y={Z0 - 4} width="8" height="8" rx="1" />
					<g className={`coins ${on("coins")}`} data-f="coins">
						{COINS.map(([x, z]) => (
							<circle key={`${x},${z}`} cx={x + X0} cy={z + Z0} r="1.8" />
						))}
					</g>
					<circle className="npc" cx={-25 + X0} cy={10 + Z0} r="2.6" />
					<rect className={`crate ${on("error")}`} data-f="error" x={-33 + X0} y={-28 + Z0} width="6" height="6" rx="0.8" />
					<g className={`shop ${on("shop")}`} data-f="shop">
						<path d={`M${27 + X0},${-43 + Z0} h5 M${38 + X0},${-43 + Z0} h5 v16 h-16 v-16`} />
					</g>
					<rect className={`chest ${on("chest")}`} data-f="chest" x={-2 + X0} y={88 + Z0} width="4" height="3" rx="0.6" />
					<g className={`deaths ${on("death")}`} data-f="death">
						{DEATHS.map(([x, z]) => (
							<Cross key={`${x},${z}`} x={x} z={z} />
						))}
					</g>
					<circle className={`quit ${on("gaveup")}`} data-f="gaveup" cx={8 + X0} cy={66 + Z0} r="3.4" />

					<g className={`screen ${on("ui")}`} data-f="ui" transform="translate(8 143)">
						<rect className="screen-frame" width="34" height="20" rx="2" />
						<rect className="hud-btn" x="25" y="9" width="12" height="5" rx="1" />
						<rect className="hud-btn" x="3" y="16" width="2.6" height="2.6" rx="0.5" />
					</g>
				</svg>
				<figcaption>
					{active ? (
						FINDING_NOTES[active]
					) : (
						<>The practice game that ships with the plugin, from above. Bot paths are simplified.</>
					)}
				</figcaption>
			</figure>
		</div>
	);
}
