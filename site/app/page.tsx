import Link from "next/link";
import { PLANS } from "@/lib/plans.ts";
import { CHECKS, DOWNLOAD_URL, INSTALL, PERSONAS, RULES } from "./content";
import { Mark, Wordmark } from "./Logo";
import PlanCard from "./PlanCard";
import ReportDemo from "./ReportDemo";

export default function Home() {
	return (
		<>
			<header className="top">
				<div className="top-inner">
					<Link href="/" aria-label="BotSpot home">
						<Wordmark />
					</Link>
					<nav aria-label="Main">
						<a className="top-anchor" href="#checks">
							What it checks
						</a>
						<a className="top-anchor" href="#install">
							Install
						</a>
						<a className="top-anchor" href="#pricing">
							Pricing
						</a>
						<a href="/login">Sign in</a>
						<a className="button small" href={DOWNLOAD_URL} download>
							Download
						</a>
					</nav>
				</div>
			</header>

			<main>
				<section className="hero">
					<h1>Find out where new players get stuck, before they do.</h1>
					<p className="lede">
						BotSpot is a Roblox Studio plugin. Bots play the first few minutes of your game like brand-new
						players, then tell you where they died, gave up, couldn&apos;t find things or hit an error.
					</p>
					<div className="actions">
						<a className="button" href={DOWNLOAD_URL} download>
							Download the plugin
						</a>
						<a className="button secondary" href="#pricing">
							See plans
						</a>
					</div>
					<p className="note">Early version. Runs inside Roblox Studio, on places you own.</p>
					<ReportDemo />
					<p className="hint">
						Point at or tap a line of the report to see where it happened. The map is drawn for this page; your
						own reports are the text.
					</p>
				</section>

				<section className="section" aria-labelledby="checks">
					<h2 id="checks">What the bots check</h2>
					<p className="section-lede">
						No setup in your game. The bots look around like a player would and write down what happened.
					</p>
					<dl className="checks">
						{CHECKS.map((c) => (
							<div key={c.title} className="check">
								<dt>{c.title}</dt>
								<dd>
									<p>{c.body}</p>
									<code>{c.line}</code>
								</dd>
							</div>
						))}
					</dl>
				</section>

				<section className="section" aria-labelledby="personas">
					<h2 id="personas">Three kinds of new player</h2>
					<p className="section-lede">
						Each run plays your game three ways, because real players don&apos;t all play alike.
					</p>
					<div className="cast">
						<img
							src="/art/three-bots.webp"
							width={2400}
							height={1000}
							loading="lazy"
							alt="Three block-shaped bots on a dark map: a blue one wandering, a yellow one at the edge of a lava gap with a chest on the far side, and a pink one walking further back."
						/>
						<div className="personas">
							{PERSONAS.map((p) => (
								<div key={p.name}>
									<h3>
										<Mark />
										{p.name}
									</h3>
									<p>{p.body}</p>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="section" id="install" aria-labelledby="install-title">
					<h2 id="install-title">Install in two minutes</h2>
					<ol className="steps">
						{INSTALL.map((s, i) => (
							<li key={s.title}>
								<span className="step-n" aria-hidden="true">
									{i + 1}
								</span>
								<h3>{s.title}</h3>
								<p>{s.body}</p>
							</li>
						))}
					</ol>
				</section>

				<section className="section" id="pricing" aria-labelledby="pricing-title">
					<h2 id="pricing-title">Pricing</h2>
					<p className="section-lede">
						The bots are free to run. Pay when you want your reports kept online, with the history of every run and
						a place your team can read them.
					</p>
					<div className="plans">
						{Object.values(PLANS).map((p) => (
							<PlanCard
								key={p.id}
								plan={p}
								action={
									p.id === "free" ? (
										<a className="button" href={DOWNLOAD_URL} download>
											Download the plugin
										</a>
									) : (
										<a className="button" href="/login?next=/dashboard">
											Get {p.name}
										</a>
									)
								}
							/>
						))}
					</div>
				</section>

				<section className="section rules" aria-labelledby="rules">
					<h2 id="rules">Rules we keep</h2>
					<ul>
						{RULES.map((r) => (
							<li key={r}>{r}</li>
						))}
					</ul>
				</section>
			</main>

			<footer className="foot">
				<Wordmark />
				<p>BotSpot is an independent tool and isn&apos;t made by or affiliated with Roblox Corporation.</p>
			</footer>
		</>
	);
}
