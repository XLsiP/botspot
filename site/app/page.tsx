import ReportDemo from "./ReportDemo";
import { PLANS } from "@/lib/plans.ts";
import { CHECKS, DOWNLOAD_URL, INSTALL, PERSONAS, RULES } from "./content";

export default function Home() {
	return (
		<>
			<header className="top">
				<a className="wordmark" href="/">
					AI Playtester
				</a>
				<nav aria-label="Main">
					<a href="#install">Install</a>
					<a href="#pricing">Pricing</a>
					<a href="/login">Sign in</a>
				</nav>
			</header>

			<main>
				<section className="hero">
					<div className="hero-inner">
					<div className="hero-copy">
						<h1>Find out where new players get stuck, before they do.</h1>
						<p className="lede">
							AI Playtester is a Roblox Studio plugin. Bots play the first few minutes of your game like
							brand-new players, then tell you where they died, gave up, couldn&apos;t find things or
							hit an error.
						</p>
						<div className="actions">
							<a className="button" href={DOWNLOAD_URL} download>
								Download the plugin
							</a>
							<span className="note">Early version. Runs inside Roblox Studio, on places you own.</span>
						</div>
					</div>
					<ReportDemo />
					<p className="hint">Point at or tap a line of the report to see it on the map.</p>
					</div>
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
					<p className="section-lede">Each run plays your game three ways, because real players don&apos;t all play alike.</p>
					<div className="personas">
						{PERSONAS.map((p) => (
							<div key={p.name}>
								<h3>{p.name}</h3>
								<p>{p.body}</p>
							</div>
						))}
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
								<div>
									<h3>{s.title}</h3>
									<p>{s.body}</p>
								</div>
							</li>
						))}
					</ol>
					<a className="button" href={DOWNLOAD_URL} download>
						Download the plugin
					</a>
				</section>

				<section className="section" id="pricing" aria-labelledby="pricing-title">
					<h2 id="pricing-title">Pricing</h2>
					<p className="section-lede">
						The bots are free to run. Pay when you want your reports kept online, with the history of every run
						and a place your team can read them.
					</p>
					<div className="plans">
						{Object.values(PLANS).map((p) => (
							<div key={p.id} className={p.id === "pro" ? "plan plan-pro" : "plan"}>
								<h3>{p.name}</h3>
								<p className="plan-price">
									{p.priceMonthly === 0 ? "Free" : `$${p.priceMonthly}`}
									{p.priceMonthly ? <span> a month</span> : null}
								</p>
								<p className="muted">{p.blurb}</p>
								<ul>
									{p.features.map((f) => (
										<li key={f}>{f}</li>
									))}
								</ul>
								{p.id === "free" ? (
									<a className="button secondary" href={DOWNLOAD_URL} download>
										Download the plugin
									</a>
								) : (
									<a className="button" href="/login?next=/dashboard">
										Start {p.name}
									</a>
								)}
							</div>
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
				<p>
					AI Playtester is an independent tool and isn&apos;t made by or affiliated with Roblox Corporation.
				</p>
			</footer>
		</>
	);
}
