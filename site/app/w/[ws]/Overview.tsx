import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon } from "../../icons";
import type { Mark } from "@/lib/compare.ts";
import { ago, type Bar, type Overview as Data, type Recurring, type When } from "@/lib/overview.ts";
import CopyBrief from "./reports/[id]/CopyBrief.tsx";

// One game's Overview. Everything shown comes from lib/overview.ts, and titles, names and details hold
// text from the game, so they are only ever rendered as text. Without `ws` it's the example an empty
// account shows: the same page with nothing to click.
type Props = { data: Data; now: number; ws: string | null; shared?: boolean };

const utc = (iso: string) => `${new Date(iso).toUTCString().slice(5, 22)} UTC`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tests = (n: number) => `${n} ${n === 1 ? "test" : "tests"}`;

function Ago({ at, now }: { at: string; now: number }) {
	return (
		<time dateTime={at} title={utc(at)}>
			{ago(at, now)}
		</time>
	);
}

function MaybeLink({ href, className, label, children }: { href: string | null; className?: string; label?: string; children: ReactNode }) {
	return href ? (
		// A page of these would otherwise all be fetched in advance.
		<Link href={href} className={className} aria-label={label} prefetch={false}>
			{children}
		</Link>
	) : (
		<span className={className}>{children}</span>
	);
}

/** What one test's column says, for people who can't see it. */
function barLabel(b: Bar): string {
	return b.finished ? `${utc(b.at)}: ${b.first} to fix first, ${b.look} worth a look` : `${utc(b.at)}: cut short, so not counted`;
}

function History({ bars, report, now }: { bars: Bar[]; report: (t: When) => string | null; now: number }) {
	const most = Math.max(1, ...bars.filter((b) => b.finished).map((b) => b.first + b.look));
	const size = (n: number) => ({ height: `${(n / most) * 100}%` });
	return (
		<section aria-labelledby="ov-history">
			<h2 id="ov-history">How it moved</h2>
			<div className="ov-chart">
				<div className="ov-key" aria-hidden="true">
					<span>
						<i className="is-first" />
						To fix first
					</span>
					<span>
						<i />
						Worth a look
					</span>
				</div>
				<ol>
					{bars.map((b) => (
						<li key={b.id}>
							<MaybeLink href={report(b)} className="ov-bar" label={barLabel(b)}>
								<span className="ov-stack" aria-hidden="true" title={barLabel(b)}>
									{!b.finished ? <i className="is-cut" /> : null}
									{b.finished && b.look > 0 ? <i style={size(b.look)} /> : null}
									{b.finished && b.first > 0 ? <i className="is-first" style={size(b.first)} /> : null}
								</span>
								<b aria-hidden="true">{b.finished ? b.first : "?"}</b>
								<span aria-hidden="true">{b.finished ? b.look : "?"}</span>
							</MaybeLink>
							{report(b) ? null : <span className="ov-hidden">{barLabel(b)}</span>}
						</li>
					))}
				</ol>
				<p className="ov-ends" aria-hidden="true" style={{ "--tests": bars.length } as CSSProperties}>
					<span>{ago(bars[0]!.at, now)}</span>
					<span>{ago(bars.at(-1)!.at, now)}</span>
				</p>
			</div>
			{bars.some((b) => !b.finished) ? (
				<p className="ov-note">A dotted box is a test that was cut short, so its problems can&apos;t be counted.</p>
			) : null}
		</section>
	);
}

function Back({ list }: { list: Recurring[] }) {
	const dot = (m: Mark, i: number) => <i key={i} className={m} />;
	return (
		<section aria-labelledby="ov-back">
			<h2 id="ov-back">Keeps coming back</h2>
			<ul className="ov-rows">
				{list.map((p, i) => (
					<li key={i} className="ov-back">
						<h3>{p.title}</h3>
						{p.detail ? <p className="ov-text">{p.detail}</p> : null}
						<p>
							<span className="dots" aria-hidden="true">
								{p.marks.map(dot)}
							</span>
							Seen in {p.seen} of {tests(p.could)}
							{p.blind > 0 ? `, ${p.blind} couldn't check` : ""}
						</p>
					</li>
				))}
			</ul>
		</section>
	);
}

function Players({ data }: { data: Data }) {
	const names = data.players.map((p) => p.name);
	const twice = (name: string) => names.indexOf(name) !== names.lastIndexOf(name);
	return (
		<section aria-labelledby="ov-players">
			<h2 id="ov-players">How each kind of player did</h2>
			<ul className="ov-rows ov-players">
				{data.players.map((p, i) => (
					<li key={i}>
						<h3>{twice(p.name) ? `${p.name} (bot ${p.id})` : p.name}</h3>
						<p>
							{capital(p.how)} at {p.seconds}&nbsp;s
						</p>
						{data.tracked ? (
							<>
								<p>{p.deaths}</p>
								<p>{p.reached} reached</p>
							</>
						) : null}
					</li>
				))}
			</ul>
			<p className="ov-note">
				{data.tracked ? "" : "This game doesn't tell the bots about deaths and goals, so they aren't counted. "}
				The goal seeker heads for the nearest thing that looks important, the explorer wanders, and the impatient player quits soonest when nothing new happens.
			</p>
			{data.morePlayers > 0 ? <p className="ov-note">And {data.morePlayers} more in the report.</p> : null}
		</section>
	);
}

export default function Overview({ data, now, ws, shared = false }: Props) {
	const { basis, before } = data;
	const report = (t: When) => (ws ? `/w/${ws}/reports/${t.id}` : null);
	const game = `?game=${encodeURIComponent(data.game)}`;
	const stale = basis !== null && basis.id !== data.latest.id;
	return (
		<div className="ov">
			<section className="ov-status" aria-labelledby="ov-game">
				<div>
					<p className="ov-game" id="ov-game">
						<Icon name="game" />
						<span className="clip">{data.game}</span>
					</p>
					<h2>{data.status.text}</h2>
					{data.status.note ? <p>{data.status.note}</p> : null}
					<p className="muted">
						Last test uploaded <Ago at={data.latest.at} now={now} />. {data.platform === "roblox" ? "Roblox" : "Web"}
						{data.bots != null ? `, ${data.bots} ${data.bots === 1 ? "bot" : "bots"}` : ""}.
					</p>
				</div>
				{ws ? (
					<Link className="button secondary small" href={report(data.latest)!} prefetch={false}>
						Open the report
					</Link>
				) : null}
			</section>

			{basis ? (
				<section aria-label="Numbers">
					<dl className="ov-numbers">
						{data.numbers.map((n) => (
							<div key={n.label}>
								<dt>{n.label}</dt>
								<dd>
									<b>{n.value}</b>
									{n.change ? <span>{n.change}</span> : null}
								</dd>
							</div>
						))}
					</dl>
					<p className="ov-note">
						{stale ? (
							<>
								From the last test that finished, <Ago at={basis.at} now={now} />.{" "}
							</>
						) : null}
						{before ? (
							<>
								Compared with the finished test before it, <Ago at={before.at} now={now} />. Bots play a little differently every run, so one
								step up or down can be luck.
							</>
						) : (
							"Upload another test after your next change, and each number will say if it went up or down."
						)}
						{data.setupNote ? ` ${data.setupNote}` : ""}
					</p>
				</section>
			) : null}

			<div className="ov-columns">
				<div>
					{data.history.length > 0 ? <History bars={data.history} report={report} now={now} /> : null}

					{data.fix.length > 0 ? (
						<section aria-labelledby="ov-fix">
							<div className="ov-head">
								<h2 id="ov-fix">Fix next</h2>
								{ws ? <CopyBrief key={data.fixFrom.id} brief={data.brief} short /> : null}
							</div>
							<ol className="ov-rows">
								{data.fix.map((f) => (
									<li key={f.id} className="ov-fix">
										<span className="finding-id">{f.id}</span>
										<div>
											<h3>{f.title}</h3>
											<p className="ov-text">{f.line}</p>
										</div>
										{f.first ? null : <span className="ov-look">Worth a look</span>}
									</li>
								))}
							</ol>
							{ws ? (
								<p className="ov-note">
									<Link href={report(data.fixFrom)!} prefetch={false}>
										{data.moreToFix > 0 ? `See ${data.moreToFix} more in this report` : "See this report in full"}
									</Link>
								</p>
							) : null}
						</section>
					) : null}

					{data.players.length > 0 ? <Players data={data} /> : null}
				</div>
				<div>
					{data.recurring.length > 0 ? <Back list={data.recurring} /> : null}

					<section aria-labelledby="ov-recent">
						<h2 id="ov-recent">Recent tests</h2>
						<ol className="ov-rows ov-recent">
							{data.recent.map((t) => (
								<li key={t.id}>
									<MaybeLink href={report(t)}>
										<span>{t.status.short}</span>
										<Ago at={t.at} now={now} />
									</MaybeLink>
								</li>
							))}
						</ol>
						{data.copies > 0 ? (
							<p className="ov-note">
								{data.copies === 1 ? "1 upload is a copy" : `${data.copies} uploads are copies`} of another test here, so{" "}
								{data.copies === 1 ? "it isn't" : "they aren't"} counted again.
							</p>
						) : null}
						{ws ? (
							<p className="actions">
								{data.recent.length > 1 ? (
									<Link
										className="button secondary small"
										// The compare page picks one platform when two games share a name; a report's id says which.
										href={`/w/${ws}/compare${game}${shared ? `&from=${data.latest.id}` : ""}`}
									>
										Compare before and after
									</Link>
								) : null}
								<Link href={`/w/${ws}/reports${game}`}>All reports of this game</Link>
							</p>
						) : null}
					</section>
				</div>
			</div>
		</div>
	);
}
