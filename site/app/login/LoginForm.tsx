"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Bot } from "../Logo";
import { sendSignInLink, signInWithDiscord } from "./actions.ts";

// What was last sent. An error comes back as a new page, which would otherwise empty the field.
let lastTry = "";
// The first entrance is skipped after an error: the bot is already there to shake its head.
let entered = false;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The bot peeks in from the left edge, then a corner, then pops up in the middle of the headline and stays
// for ten seconds, slowly looking around. Then it squashes flat into the line it came from and starts over.
// The moves are in globals.css; each one's end starts the next. With reduced motion nothing plays, so nothing
// ends and the bot just stays. It also reacts: it looks down at the field, bobs while the link is sent (and
// doesn't leave until that's done) and shakes its head at an error. The form never waits for it.
function Fields({ error: sentBack, byEmail }: { error?: string; byEmail: boolean }) {
	const { pending } = useFormStatus();
	const [email, setEmail] = useState(sentBack ? lastTry : "");
	const [focused, setFocused] = useState(false);
	const [settled, setSettled] = useState(entered || Boolean(sentBack));
	const [round, setRound] = useState(0);
	const [leaving, setLeaving] = useState(false);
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
				<div key={round} className="peekers" aria-hidden="true">
					<span className="peeker is-side">
						<Bot />
					</span>
					<span className="peeker is-corner">
						<Bot />
					</span>
				</div>
			)}
			<h1>
				Bots{" "}
				<span
					key={round}
					onAnimationEnd={(e) => {
						if (e.animationName === "lurk") {
							setLeaving(true);
							setSettled(true); // so it's still standing there if a send interrupts the exit
						}
						if (e.animationName === "vanish") {
							setLeaving(false);
							setSettled(false);
							setRound(round + 1);
						}
					}}
					className={`lurker${settled ? " is-settled" : ""}${focused ? " is-watching" : ""}${pending ? " is-sending" : leaving ? " is-leaving" : ""}`}
					aria-hidden="true"
				>
					<span ref={bot}>
						<Bot />
					</span>
				</span>{" "}
				test <br />
				your game first
			</h1>
			{byEmail ? null : <p className="login-foot">Sign in or start free</p>}
			<button className="button" type="submit" formAction={signInWithDiscord} formNoValidate disabled={pending}>
				{pending && !byEmail ? "Opening Discord…" : "Continue with Discord"}
			</button>
			{byEmail ? (
				<EmailFields email={email} setEmail={setEmail} setFocused={setFocused} error={error} pending={pending} />
			) : error ? (
				<p id="login-error" className="login-foot form-error" role="alert">
					{error}
				</p>
			) : (
				<p className="login-foot">
					We use your Discord name and email to run your account. By signing in you agree to the{" "}
					<a href="/terms">terms</a> and <a href="/privacy">privacy page</a>.
				</p>
			)}
		</>
	);
}

function EmailFields({
	email,
	setEmail,
	setFocused,
	error,
	pending,
}: {
	email: string;
	setEmail: (value: string) => void;
	setFocused: (value: boolean) => void;
	error?: string;
	pending: boolean;
}) {
	return (
		<>
			<label htmlFor="email">Or use your email</label>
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
			<button className="button secondary" type="submit" disabled={pending}>
				{pending ? "Sending your link…" : "Email me a sign-in link"}
			</button>
		</>
	);
}

export default function LoginForm({ next, error, email }: { next: string; error?: string; email: boolean }) {
	return (
		<form
			action={sendSignInLink}
			className="login-form"
			onSubmit={(e) => {
				lastTry = String(new FormData(e.currentTarget).get("email") ?? "");
			}}
		>
			<input type="hidden" name="next" value={next} />
			<Fields error={error} byEmail={email} />
		</form>
	);
}
