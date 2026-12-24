"use client";

import { useActionState, useState } from "react";
import { createKey, type KeyState } from "./actions.ts";

export default function KeyForm({ ws }: { ws: string }) {
	const [state, action, pending] = useActionState<KeyState, FormData>(createKey, {});
	const [copied, setCopied] = useState(false);

	return (
		<>
			<form action={action} className="card-form">
				<input type="hidden" name="ws" value={ws} />
				<label htmlFor="key-name">New key</label>
				<input id="key-name" name="name" placeholder="Name, such as My laptop" maxLength={60} />
				<button type="submit" className="button small" disabled={pending}>
					{pending ? "Creating…" : "Create key"}
				</button>
			</form>
			{state.error ? (
				<p className="form-error" role="alert">
					{state.error}
				</p>
			) : null}
			{state.key ? (
				<div className="new-key" role="status">
					<p>Copy this key now. It won&apos;t be shown again.</p>
					<code>{state.key}</code>
					<button
						type="button"
						className="button small secondary"
						onClick={async () => {
							try {
								await navigator.clipboard.writeText(state.key ?? "");
								setCopied(true);
							} catch {
								setCopied(false);
							}
						}}
					>
						{copied ? "Copied" : "Copy"}
					</button>
				</div>
			) : null}
		</>
	);
}
