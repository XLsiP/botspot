"use client";

import { useState } from "react";

// `short` is only the button, for a page that links to the full report.
export default function CopyBrief({ brief, short = false }: { brief: string; short?: boolean }) {
	const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
	const button = (
		<button
			type="button"
			className="button small"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(brief);
					setState("copied");
				} catch {
					setState("failed");
				}
			}}
		>
			{state === "copied" ? "Copied" : "Copy for AI"}
		</button>
	);
	if (short) {
		return (
			<>
				{button}
				<p role="status" className="form-error for-ai-status">
					{state === "failed" ? "Couldn't copy. Open the report and copy it from there." : ""}
				</p>
			</>
		);
	}
	return (
		<section className="for-ai" aria-labelledby="for-ai">
			<div>
				<h2 id="for-ai">For your AI</h2>
				<p className="muted">
					A short version of this report for the AI you build with. Paste it in and ask it to fix F1.
				</p>
			</div>
			{button}
			<p role="status" className="form-error for-ai-status">
				{state === "failed" ? "Couldn't copy. Open the text below and copy it by hand." : ""}
			</p>
			<details className="fold">
				<summary>See the AI version</summary>
				<pre className="output">{brief}</pre>
			</details>
		</section>
	);
}
