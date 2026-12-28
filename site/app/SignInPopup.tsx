"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SignInOptions } from "@/lib/signIn.ts";
import { Bot } from "./Logo";
import SignInFields, { MODES, NOTES } from "./login/SignInFields";
import "./public.css";

let options: Promise<SignInOptions> | undefined;

// One request per visit. A failed one is forgotten, so the next click asks again.
export function loadSignInOptions(): Promise<SignInOptions> {
	options ??= fetch("/api/sign-in-options", { signal: AbortSignal.timeout(6000) })
		.then((res) => {
			if (!res.ok) throw new Error(`Sign-in options: ${res.status}`);
			return res.json() as Promise<SignInOptions>;
		})
		.catch((error) => {
			options = undefined;
			throw error;
		});
	return options;
}

const COPY = {
	login: { title: "Sign in to download BotSpot", note: "The plugin is free, and so is the account." },
	signup: { title: "Create your free account", note: NOTES.signup },
};

// The sign-in page, small enough to sit over the homepage. A failed try lands on the full page with its message.
export default function SignInPopup({ next, onClose }: { next: string; onClose: () => void }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const pressedOutside = useRef(false);
	const [ways, setWays] = useState<SignInOptions | null>(null);
	const [mode, setMode] = useState<"login" | "signup">("login");

	useEffect(() => {
		dialog.current?.showModal();
		let here = true;
		loadSignInOptions().then(
			(found) => here && setWays(found),
			() => here && window.location.assign(`/login?next=${encodeURIComponent(next)}`),
		);
		return () => {
			here = false;
		};
	}, [next]);

	// Ready to type, except on touch screens, where a keyboard would jump up over the other ways in.
	useEffect(() => {
		if (ways && window.matchMedia("(pointer: fine)").matches) {
			dialog.current?.querySelector<HTMLInputElement>("#email")?.focus();
		}
	}, [ways, mode]);

	const { title, note } = COPY[mode];
	return createPortal(
		<dialog
			ref={dialog}
			className="popup"
			aria-labelledby="popup-title"
			onClose={onClose}
			// The press has to start outside too, or selecting text and letting go out there would close it.
			onPointerDown={(e) => {
				pressedOutside.current = e.target === dialog.current;
			}}
			onClick={(e) => {
				if (pressedOutside.current && e.target === dialog.current) dialog.current.close();
			}}
		>
			<div className="popup-card">
				<button type="button" className="popup-close" aria-label="Close" onClick={() => dialog.current?.close()}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				</button>
				<form action={MODES[mode].action} className="login-form">
					<span className="popup-bot">
						<Bot />
					</span>
					<h2 id="popup-title">{title}</h2>
					<p id="popup-note" className="login-foot">
						{note}
					</p>
					{ways ? (
						<SignInFields
							key={mode}
							mode={mode}
							next={next}
							byEmail={ways.byEmail}
							providers={ways.providers}
							describedBy="popup-note"
							// Without email, both versions are the same buttons, so there's nothing to switch to.
							foot={
								ways.byEmail ? (
									<>
										{mode === "login" ? "New to BotSpot?" : "Already have an account?"}{" "}
										<button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
											{mode === "login" ? "Create account" : "Sign in"}
										</button>
									</>
								) : null
							}
						/>
					) : (
						<div className="popup-waiting" role="status" aria-label="Loading the ways to sign in">
							<span />
							<span />
							<span />
							<span />
						</div>
					)}
				</form>
			</div>
		</dialog>,
		document.body,
	);
}
