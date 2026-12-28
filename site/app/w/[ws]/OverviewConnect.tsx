import Link from "next/link";
import Overview from "./Overview.tsx";
import { exampleOverview } from "./overviewExample.ts";

type Step = { title: string; body: string; done: boolean; href?: string; action?: string };

/** The Overview before the first report: what to do, and what it's for. */
export default function OverviewConnect({ ws, hasKey, keyUsed, now }: { ws: string; hasKey: boolean; keyUsed: boolean; now: number }) {
	const steps: Step[] = [
		{
			title: "Install the plugin",
			body: keyUsed ? "It has reached BotSpot with one of your keys." : "It adds two buttons to Studio. BotSpot can't see your Studio, so this gets its tick when the plugin first uses your key.",
			done: keyUsed,
			href: `/w/${ws}/download`,
			action: "Get the plugin",
		},
		{
			title: "Make an upload key",
			body: hasKey ? "You have one. It lets the plugin send reports to this space." : "It lets the plugin send reports to this space. You paste it into Studio once.",
			done: hasKey,
			href: `/w/${ws}/settings#keys`,
			action: "Make a key",
		},
		{
			title: "Run the bots and upload the report",
			body: "Open your game in Studio and click Run bots. When they're done, click Upload report. Your game shows up here.",
			done: false,
		},
	];
	// Someone with a key has most likely installed the plugin already, tick or not.
	const next = hasKey ? 2 : steps.findIndex((s) => !s.done);
	return (
		<>
			<div className="ov ov-connect">
				<h2>Connect your game</h2>
				<p>Three steps, and this page starts telling you where new players get stuck.</p>
				<ol>
					{steps.map((s, i) => (
						<li key={s.title} className={s.done ? "is-done" : undefined}>
							<span className="ov-step" aria-hidden="true">
								{s.done ? (
									<svg viewBox="0 0 16 16">
										<path d="M3.5 8.5l3 3 6-7" />
									</svg>
								) : (
									i + 1
								)}
							</span>
							<div>
								<h3>
									{s.title}
									{s.done ? <span className="ov-hidden"> (done)</span> : null}
								</h3>
								<p>{s.body}</p>
							</div>
							{s.href && !s.done ? (
								<Link className={i === next ? "button small" : "button secondary small"} href={s.href}>
									{s.action}
								</Link>
							) : null}
						</li>
					))}
				</ol>
				<p className="ov-note">
					Making a browser game? Run the web bots with <code>--upload</code> instead of the plugin.
				</p>
			</div>
			<section className="ov-example" aria-labelledby="ov-example">
				<div className="ov-example-head">
					<h2 id="ov-example">Example</h2>
					<p>A made-up game after three tests. Yours will look like this.</p>
				</div>
				<Overview data={exampleOverview(now)} now={now} ws={null} />
			</section>
		</>
	);
}
