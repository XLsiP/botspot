"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Mark } from "../../Logo";
import { createSetupPrompt } from "./setup.ts";

type State = "idle" | "making" | "copied" | "manual" | "failed";

// After Supabase's "Prompt your agent" card: one button copies everything an AI needs, the other is for doing it by
// hand. Each visit makes one key at most: a second click copies the same prompt again.
export default function PromptCard({ ws, guide }: { ws: string; guide: string }) {
	const [state, setState] = useState<State>("idle");
	const [error, setError] = useState("");
	const [prompt, setPrompt] = useState<string | null>(null);
	const making = useRef<Promise<string> | null>(null);

	function getPrompt(): Promise<string> {
		making.current ??= createSetupPrompt(ws).then((made) => {
			if ("error" in made) {
				setError(made.error);
				throw new Error(made.error);
			}
			setPrompt(made.prompt);
			return made.prompt;
		});
		return making.current;
	}

	async function copy() {
		setState("making");
		setError("Couldn't make the prompt. Check your connection and try again.");
		const text = getPrompt();
		const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
		blob.catch(() => {}); // a failure is shown below, from `text`
		// Safari only allows copying right inside the click, so the clipboard gets the promise, not the finished text.
		const copied = (
			typeof ClipboardItem === "undefined"
				? text.then((t) => navigator.clipboard.writeText(t))
				: Promise.resolve().then(() =>
						navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]),
					)
		).then(
			() => true,
			() => false,
		);
		try {
			await text;
		} catch {
			making.current = null; // so the next click tries again
			setState("failed");
			return;
		}
		setState((await copied) ? "copied" : "manual");
	}

	return (
		<section className="prompt-card" aria-labelledby="prompt-card">
			<Mark />
			<div className="prompt-words">
				<h2 id="prompt-card">Prompt your AI</h2>
				<p>
					Paste one prompt into Claude, ChatGPT, Cursor or any AI app. It sets BotSpot up with you, for whatever game
					you&apos;re making.
				</p>
			</div>
			<div className="prompt-buttons">
				<button type="button" className="button" onClick={copy} disabled={state === "making"}>
					{state === "making" ? "Making your key…" : state === "copied" ? "Copied" : "Copy prompt"}
				</button>
				<Link className="button secondary" href={guide}>
					Connect yourself
				</Link>
			</div>
			<p className={`prompt-note${state === "failed" ? " form-error" : ""}`} role="status">
				{state === "copied"
					? "Copied. Now paste it into your AI app and send it. It has your own upload key inside, so don't post it anywhere public."
					: state === "manual"
						? "Your browser didn't let us copy it. Open the prompt below and copy it by hand."
						: state === "failed"
							? error
							: "Copying makes an upload key just for you and puts it in the prompt. The key can only add reports to this space."}
			</p>
			{prompt ? (
				<details className="fold" open={state === "manual"}>
					<summary>See the prompt</summary>
					<pre className="output">{prompt}</pre>
				</details>
			) : null}
		</section>
	);
}
