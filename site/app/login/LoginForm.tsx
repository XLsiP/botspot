"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { Provider } from "@/lib/signIn.ts";
import { Bot } from "../Logo";
import SignInFields, { MODES, NOTES, type Mode } from "./SignInFields";

// The first entrance is skipped after an error: the bot is already there to shake its head.
let entered = false;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The bot peeks in from the left edge, then a corner, then pops up in the middle of the headline and stays
// for ten seconds, slowly looking around. Then it squashes flat into the line it came from and starts over.
// The moves are in globals.css; each one's end starts the next. With reduced motion nothing plays, so nothing
// ends and the bot just stays. It also reacts: it looks down at the fields, bobs while the form is sent (and
// doesn't leave until that's done) and shakes its head at an error. The form never waits for it.
function Headline({ error, focused }: { error?: string; focused: boolean }) {
	const { pending } = useFormStatus();
	const [settled, setSettled] = useState(entered || Boolean(error));
	const [round, setRound] = useState(0);
	const [leaving, setLeaving] = useState(false);
	const bot = useRef<HTMLSpanElement>(null);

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
		</>
	);
}

type Props = { mode: Mode; next: string; error?: string; byEmail: boolean; providers: Provider[] };

export default function LoginForm({ mode, next, error: sentBack, byEmail, providers }: Props) {
	const [focused, setFocused] = useState(false);
	const [edited, setEdited] = useState(false);
	// The message goes away as soon as the visitor changes something or tries again.
	const error = edited ? undefined : sentBack;
	const query = `?next=${encodeURIComponent(next)}`;
	const note = error ?? (byEmail ? NOTES[mode] : undefined);

	let foot: ReactNode = null;
	if (mode === "login") foot = <Link href={`/signup${query}`}>Don&apos;t have an account?</Link>;
	else if (mode === "signup") foot = <Link href={`/login${query}`}>Already have an account?</Link>;
	else if (mode === "forgot") foot = <Link href={`/login${query}`}>Back to sign in</Link>;

	return (
		<form
			action={MODES[mode].action}
			className="login-form"
			onChange={() => setEdited(true)}
			onSubmit={() => setEdited(false)}
			onFocus={(e) => setFocused(e.target instanceof HTMLInputElement)}
			onBlur={() => setFocused(false)}
		>
			<Headline error={error} focused={focused} />
			<h2>{MODES[mode].title}</h2>
			{note ? (
				<p id="login-note" className={`login-foot${error ? " form-error" : ""}`} role={error ? "alert" : undefined}>
					{note}
				</p>
			) : null}
			<SignInFields
				mode={mode}
				next={next}
				byEmail={byEmail}
				providers={providers}
				describedBy={note ? "login-note" : undefined}
				foot={foot}
			/>
		</form>
	);
}
