"use client";

import { useState } from "react";
import { FOUND } from "./content";

// What the bots found in the practice game: one picture per problem, picked with the buttons below it.
export default function ReportDemo() {
	const [active, setActive] = useState(0);

	return (
		<div className="found">
			<div className="found-stage">
				{FOUND.map((f, i) => (
					<figure key={f.id} className={i === active ? "is-on" : undefined} aria-hidden={i !== active}>
						<img
							src={`/art/found-${f.id}.webp`}
							width={2400}
							height={1200}
							fetchPriority={i === 0 ? "high" : "low"}
							alt={f.alt}
						/>
						<figcaption>
							<span>In the report</span>
							{f.lines.map((line) => (
								<code key={line}>{line}</code>
							))}
						</figcaption>
					</figure>
				))}
			</div>
			<div className="found-list" role="group" aria-label="Problems the bots found">
				{FOUND.map((f, i) => (
					<button key={f.id} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
						<strong>{f.title}</strong>
						<span>{f.body}</span>
					</button>
				))}
			</div>
		</div>
	);
}
