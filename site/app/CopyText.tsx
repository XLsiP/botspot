"use client";

import { useState } from "react";

/** A path or address to paste somewhere else, with its own Copy button. One click also selects all of it. */
export default function CopyText({ text, what }: { text: string; what: string }) {
	const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
	return (
		<span className="copy-text">
			<code>{text}</code>
			<button
				type="button"
				aria-label={`Copy ${what}`}
				onClick={() =>
					navigator.clipboard.writeText(text).then(
						() => setState("copied"),
						() => setState("failed"),
					)
				}
			>
				{state === "copied" ? "Copied" : state === "failed" ? "Select it" : "Copy"}
			</button>
		</span>
	);
}
