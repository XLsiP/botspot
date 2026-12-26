"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useState, useSyncExternalStore } from "react";
import { startSharing, stopSharing, type ShareState } from "./actions.ts";

const never = () => () => {};

// url is null while the report is private.
export default function ShareReport({ ws, id, game, url }: { ws: string; id: string; game: string; url: string | null }) {
	const [state, toggle, pending] = useActionState<ShareState>(
		async () => {
			try {
				return await (url ? stopSharing(ws, id) : startSharing(ws, id));
			} catch (e) {
				// No signal: say so here instead of losing the whole report to an error page.
				unstable_rethrow(e);
				return {
					error: url
						? "Couldn't reach BotSpot, so the link may still work. Check your connection and refresh."
						: "Couldn't reach BotSpot. Check your connection and refresh.",
				};
			}
		},
		{},
	);
	// Phones have a share menu, and so do some desktop browsers. The server can't know, so it renders without.
	const canSend = useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);
	const [copied, setCopied] = useState<string | null>(null);
	const [problem, setProblem] = useState<{ link: string; text: string } | null>(null);

	async function copy(link: string) {
		try {
			await navigator.clipboard.writeText(link);
			setCopied(link);
			setProblem(null);
		} catch {
			setCopied(null);
			setProblem({ link, text: "Couldn't copy. Press and hold the link to copy it by hand." });
		}
	}

	async function send(link: string) {
		try {
			await navigator.share({ title: `BotSpot report: ${game}`, url: link });
			setProblem(null);
		} catch (e) {
			// Closing the share menu without sending isn't a problem, and neither is a double tap.
			if (e instanceof Error && (e.name === "AbortError" || e.name === "InvalidStateError")) return;
			setProblem({ link, text: "Couldn't open the share menu. Copy the link instead." });
		}
	}

	return (
		<section className="share" aria-labelledby="share">
			<div>
				<h2 id="share">Send this report</h2>
				<p className="muted">
					{url
						? "Anyone with this link can read this report without signing in. They can't see your other reports."
						: "Only people in this space can read it now. A link lets anyone you send it to read it, including error messages and any player names in them, without signing in."}
				</p>
			</div>
			{url ? (
				<>
					<input
						readOnly
						value={url}
						aria-label="Link to this report"
						onFocus={(e) => e.currentTarget.select()}
					/>
					<div className="actions">
						{canSend ? (
							<button type="button" className="button small" onClick={() => send(url)}>
								Send
							</button>
						) : null}
						<button
							type="button"
							className={canSend ? "button small secondary" : "button small"}
							onClick={() => copy(url)}
						>
							{copied === url ? "Copied" : "Copy link"}
						</button>
						<form action={toggle}>
							<button type="submit" className="link-button danger" disabled={pending}>
								{pending ? "Stopping…" : "Stop sharing"}
							</button>
						</form>
					</div>
				</>
			) : (
				<form action={toggle}>
					<button type="submit" className="button small" disabled={pending}>
						{pending ? "Creating…" : "Create a link"}
					</button>
				</form>
			)}
			<p role="status" className="form-error">
				{state.error ?? (problem && problem.link === url ? problem.text : "")}
			</p>
		</section>
	);
}
