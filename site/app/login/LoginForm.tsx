"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { MIN_PASSWORD, PROVIDERS, type Provider } from "@/lib/signIn.ts";
import { Bot } from "../Logo";
import { createAccount, savePassword, sendPasswordLink, signInWithPassword, signInWithProvider } from "./actions.ts";
import { ProviderIcon } from "./ProviderIcon";

export type Mode = "login" | "signup" | "forgot" | "password";

const MODES = {
	login: { title: "Sign in to your account", button: "Sign in", busy: "Signing in…", action: signInWithPassword },
	signup: { title: "Create your account", button: "Create account", busy: "Sending your link…", action: createAccount },
	forgot: { title: "Forgot your password?", button: "Email me a link", busy: "Sending your link…", action: sendPasswordLink },
	password: { title: "Choose a password", button: "Save and continue", busy: "Saving…", action: savePassword },
};

const NOTES: Partial<Record<Mode, string>> = {
	signup: "We'll email you a link. Open it to choose a password.",
	forgot: "We'll email you a link to choose a new one.",
	password: `At least ${MIN_PASSWORD} characters.`,
};

// What was last sent. An error comes back as a new page, which would otherwise empty the field.
let lastEmail = "";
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

function PasswordField({ isNew, describedBy }: { isNew: boolean; describedBy?: string }) {
	const [shown, setShown] = useState(false);
	return (
		<div className="login-field">
			<label htmlFor="password">Password</label>
			<input
				id="password"
				name="password"
				type={shown ? "text" : "password"}
				autoComplete={isNew ? "new-password" : "current-password"}
				minLength={isNew ? MIN_PASSWORD : undefined}
				required
				aria-describedby={describedBy}
			/>
			<button
				type="button"
				className="show-password"
				aria-label="Show password"
				aria-pressed={shown}
				onClick={() => setShown(!shown)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M2 12c2.4-4.4 5.8-6.6 10-6.6s7.6 2.2 10 6.6c-2.4 4.4-5.8 6.6-10 6.6S4.4 16.4 2 12z" />
					<circle cx="12" cy="12" r="3" />
					{shown ? null : <path d="M4 20L20 4" />}
				</svg>
			</button>
		</div>
	);
}

function Providers({ providers, alone }: { providers: Provider[]; alone: boolean }) {
	const { pending } = useFormStatus();
	const [opening, setOpening] = useState<Provider | null>(null);
	return (
		<div className={`providers${alone ? " is-alone" : ""}`}>
			{providers.map((p) => (
				<button
					key={p}
					className="button secondary"
					type="submit"
					formAction={signInWithProvider.bind(null, p)}
					formNoValidate
					disabled={pending}
					aria-label={`Continue with ${PROVIDERS[p]}`}
					onClick={() => setOpening(p)}
				>
					<ProviderIcon provider={p} />
					{pending && opening === p ? "Opening…" : `${alone ? "Continue with " : ""}${PROVIDERS[p]}`}
				</button>
			))}
		</div>
	);
}

function Submit({ mode }: { mode: Mode }) {
	const { pending, action } = useFormStatus();
	const { button, busy, action: own } = MODES[mode];
	return (
		<button className="button" type="submit" disabled={pending}>
			{pending && action === own ? busy : button}
		</button>
	);
}

type Props = { mode: Mode; next: string; error?: string; byEmail: boolean; providers: Provider[] };

export default function LoginForm({ mode, next, error: sentBack, byEmail, providers }: Props) {
	const [email, setEmail] = useState(lastEmail);
	const [focused, setFocused] = useState(false);
	const [edited, setEdited] = useState(false);
	// The message goes away as soon as the visitor changes something or tries again.
	const error = edited ? undefined : sentBack;
	const query = `?next=${encodeURIComponent(next)}`;
	const withProviders = (mode === "login" || mode === "signup") && providers.length > 0;
	const note = byEmail ? NOTES[mode] : undefined;

	let foot: ReactNode = null;
	if (mode === "login") foot = <Link href={`/signup${query}`}>Don&apos;t have an account?</Link>;
	else if (mode === "signup") foot = <Link href={`/login${query}`}>Already have an account?</Link>;
	else if (mode === "forgot") foot = <Link href={`/login${query}`}>Back to sign in</Link>;

	return (
		<form
			action={MODES[mode].action}
			className="login-form"
			onChange={() => setEdited(true)}
			onSubmit={() => {
				lastEmail = email;
				setEdited(false);
			}}
			onFocus={(e) => setFocused(e.target instanceof HTMLInputElement)}
			onBlur={() => setFocused(false)}
		>
			<input type="hidden" name="next" value={next} />
			<Headline error={error} focused={focused} />
			<h2>{MODES[mode].title}</h2>
			{error || note ? (
				<p id="login-note" className={`login-foot${error ? " form-error" : ""}`} role={error ? "alert" : undefined}>
					{error ?? note}
				</p>
			) : null}
			{byEmail && mode !== "password" ? (
				<div className="login-field">
					<label htmlFor="email">Email</label>
					<input
						id="email"
						name="email"
						type="email"
						autoComplete="email"
						placeholder="you@example.com"
						required
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						aria-describedby={error || note ? "login-note" : undefined}
					/>
				</div>
			) : null}
			{byEmail && (mode === "login" || mode === "password") ? (
				<PasswordField isNew={mode === "password"} describedBy={error || note ? "login-note" : undefined} />
			) : null}
			{byEmail && mode === "login" ? (
				<Link className="login-forgot" href={`/forgot${query}`}>
					Forgot password?
				</Link>
			) : null}
			{byEmail ? <Submit mode={mode} /> : null}
			{withProviders && byEmail ? <p className="login-or">Or continue with</p> : null}
			{withProviders ? <Providers providers={providers} alone={!byEmail} /> : null}
			{foot ? <p className="login-switch">{foot}</p> : null}
			{mode === "signup" || (mode === "login" && !byEmail) ? (
				<p className="login-terms">
					By making an account you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy page</a>.
				</p>
			) : null}
		</form>
	);
}
