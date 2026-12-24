import type { Finding, Readable } from "@/lib/readable.ts";
import CopyBrief from "./CopyBrief.tsx";

function Findings({ title, list }: { title: string; list: Finding[] }) {
	if (list.length === 0) return null;
	return (
		<>
			<h2>{title}</h2>
			<ol className="findings">
				{list.map((f) => (
					<li key={f.id} className="finding">
						<span className="finding-id">{f.id}</span>
						<div>
							<h3>{f.title}</h3>
							<p className="muted">{f.detail}</p>
							{f.items.length > 0 ? (
								<ul>
									{f.items.map((item, i) => (
										<li key={i}>{item}</li>
									))}
								</ul>
							) : null}
						</div>
					</li>
				))}
			</ol>
		</>
	);
}

// One report, two readers: the page for the developer, the brief for their AI. Everything here can
// hold text from the game, so it is only ever rendered as text.
export default function ReportView({ report, lines }: { report: Readable; lines: string[] }) {
	const background = [...report.runs, ...report.notes, ...report.other];
	return (
		<>
			<p className="verdict">{report.verdict}</p>
			<CopyBrief brief={report.brief} />

			<Findings title="Fix these first" list={report.findings.filter((f) => f.first)} />
			<Findings title="Worth a look" list={report.findings.filter((f) => !f.first)} />

			{background.length > 0 ? (
				<>
					<h2>What the bots did</h2>
					<ul className="bot-notes">
						{background.map((line, i) => (
							<li key={i}>{line}</li>
						))}
					</ul>
				</>
			) : null}

			<details className="fold">
				<summary>Show exactly what was printed</summary>
				<div className="output">
					<ul>
						{lines.map((line, i) => (
							<li key={i} style={{ whiteSpace: "pre-wrap" }}>
								{line}
							</li>
						))}
					</ul>
				</div>
			</details>
		</>
	);
}
