"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Bot } from "../Logo";
import { sendSignInLink } from "./actions.ts";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// What was last sent. An error comes back as a new page, which would otherwise empty the field.
let lastTry = "";

// The email field with the bot standing on it. It walks along above what you type, hops when the address
// looks complete, jogs while the link is being sent and shakes its head at an error. It's decoration:
// nothing waits for it, and it stands still for visitors who asked for less motion.
function Field({ error: sentBack }: { error?: string }) {
	const { pending } = useFormStatus();
	const [email, setEmail] = useState(sentBack ? lastTry : "");
	const [focused, setFocused] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const walker = useRef<HTMLSpanElement>(null);
	// The message goes away as soon as the visitor changes the address or tries again.
	const error = !pending && email === lastTry ? sentBack : undefined;
	const complete = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

	// Stand over the end of the text, or in the middle when there's nothing to look at.
	useEffect(() => {
		const el = input.current;
		const bot = walker.current;
		if (!el || !bot || calm()) return;
		const room = el.offsetWidth - bot.offsetWidth;
		let x = room / 2;
		if (email || focused) {
			const style = getComputedStyle(el);
			const pen = document.createElement("canvas").getContext("2d");
			if (!pen) return;
			pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
			const end = parseFloat(style.paddingLeft) + pen.measureText(email).width;
			x = Math.min(Math.max(end - bot.offsetWidth / 2, 0), room);
		}
		const to = `${Math.round(x)}px`;
		if (bot.style.getPropertyValue("--x") === to) return;
		bot.style.setProperty("--x", to);
		bot.classList.add("is-walking");
		const rest = setTimeout(() => bot.classList.remove("is-walking"), 280);
		return () => clearTimeout(rest);
	}, [email, focused]);

	useEffect(() => {
		if (!complete || calm()) return;
		walker.current?.firstElementChild?.animate(
			[
				{ transform: "scale(1.1, 0.84)", offset: 0.2 },
				{ transform: "translateY(-55%) scale(0.95, 1.06)", offset: 0.5 },
				{ transform: "scale(1.12, 0.84)", offset: 0.8 },
				{ transform: "none" },
			],
			{ duration: 480, easing: "ease-out" },
		);
	}, [complete]);

	useEffect(() => {
		if (!error || calm()) return;
		walker.current?.firstElementChild?.animate(
			[0, -9, 9, -7, 6, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x}deg)` })),
			{ duration: 480, easing: "ease-in-out" },
		);
	}, [error]);

	return (
		<>
			<div className="login-field">
				<span
					className={`walker${focused || email ? " is-watching" : ""}${pending ? " is-sending" : ""}${sentBack ? " has-error" : ""}`}
					ref={walker}
					aria-hidden="true"
				>
					<span className="walker-bot">
						<Bot />
					</span>
				</span>
				<input
					ref={input}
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
			</div>
			<button className="button" type="submit" disabled={pending}>
				{pending ? "Sending your link…" : "Email me a sign-in link"}
			</button>
			{/* An error takes the note's place, so the field never moves while someone is typing. */}
			{error ? (
				<p id="login-error" className="login-foot form-error" role="alert">
					{error}
				</p>
			) : (
				<p className="login-foot">We&apos;ll email you a link that signs you in. No password needed.</p>
			)}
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
			<label htmlFor="email">Sign in or start free with your email</label>
			<input type="hidden" name="next" value={next} />
			<Field error={error} />
		</form>
	);
}
