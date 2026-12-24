"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Bot } from "../Logo";
import { sendSignInLink } from "./actions.ts";

// What was last sent. An error comes back as a new page, which would otherwise empty the field.
let lastTry = "";
// The bot makes its entrance once per visit, not again after an error.
let entered = false;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The bot peeks in from the left edge, then a corner, then pops up in the middle of the headline and stays
// there, slowly ducking and looking around on repeat (globals.css). It also reacts: it looks down at the
// field, bobs while the link is sent and shakes its head at an error. The form never waits for it.
function Fields({ error: sentBack }: { error?: string }) {
	const { pending } = useFormStatus();
	const [email, setEmail] = useState(sentBack ? lastTry : "");
	const [focused, setFocused] = useState(false);
	const [settled] = useState(entered || Boolean(sentBack));
	const bot = useRef<HTMLSpanElement>(null);
	// The message goes away as soon as the visitor changes the address or tries again.
	const error = !pending && email === lastTry ? sentBack : undefined;

	useEffect(() => {
		entered = true;
	}, []);

	useEffect(() => {
		if (!error || calm()) return;
		bot.current?.animate(
			[0, -9, 9, -7, 6, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x}deg)` })),
			{ duration: 500, easing: "ease-in-out" },
		);
	}, [error]);

	return (
		<>
			{!settled && (
				<div className="peekers" aria-hidden="true">
					<span className="peeker is-side">
						<Bot />
					</span>
					<span className="peeker is-corner">
						<Bot />
					</span>
				</div>
			)}
			<h1 className="login-hello">
				Hello{" "}
				<span
					className={`lurker${settled ? " is-settled" : ""}${focused ? " is-watching" : ""}${pending ? " is-sending" : ""}`}
					aria-hidden="true"
				>
					<span ref={bot}>
						<Bot />
					</span>
				</span>{" "}
				human
			</h1>
			<label htmlFor="email">Sign in or start free with your email</label>
			<input
				id="email"
				name="email"
				type="email"
				autoComplete="email"
				placeholder="you@example.com"
				required
				value={email}
				onChange={(e) => setEmail(e.target.value)}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				aria-describedby={error ? "login-error" : undefined}
			/>
			{/* An error takes the note's place, so the field never moves while someone is typing. */}
			{error ? (
				<p id="login-error" className="login-foot form-error" role="alert">
					{error}
				</p>
			) : (
				<p className="login-foot">We&apos;ll email you a link that signs you in. No password needed.</p>
			)}
			<button className="button" type="submit" disabled={pending}>
				{pending ? "Sending your link…" : "Email me a sign-in link"}
			</button>
		</>
	);
}

export default function LoginForm({ next, error }: { next: string; error?: string }) {
	return (
		<form
			action={sendSignInLink}
			className="login-form"
			onSubmit={(e) => {
				lastTry = String(new FormData(e.currentTarget).get("email") ?? "");
			}}
		>
			<input type="hidden" name="next" value={next} />
			<Fields error={error} />
		</form>
	);
}
