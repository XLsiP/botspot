"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { MIN_PASSWORD, PROVIDERS, type Provider } from "@/lib/signIn.ts";
import "../public.css";
import { createAccount, savePassword, sendPasswordLink, signInWithPassword, signInWithProvider } from "./actions.ts";
import { ProviderIcon } from "./ProviderIcon";

export type Mode = "login" | "signup" | "forgot" | "password";

export const MODES = {
	login: { title: "Sign in to your account", button: "Sign in", busy: "Signing in…", action: signInWithPassword },
	signup: { title: "Create your account", button: "Create account", busy: "Sending your link…", action: createAccount },
	forgot: { title: "Forgot your password?", button: "Email me a link", busy: "Sending your link…", action: sendPasswordLink },
	password: { title: "Choose a password", button: "Save and continue", busy: "Saving…", action: savePassword },
};

export const NOTES: Partial<Record<Mode, string>> = {
	signup: "We'll email you a link. Open it to choose a password.",
	forgot: "We'll email you a link to choose a new one.",
	password: `At least ${MIN_PASSWORD} characters.`,
};

// What was last typed. An error comes back as a new page, which would otherwise empty the field.
let lastEmail = "";

const LAST_PROVIDER = "botspot-last-provider";
// Reading or writing throws in browsers that block storage. Then there's just no "Last used" tag.
function lastProvider(): string | null {
	try {
		return localStorage.getItem(LAST_PROVIDER);
	} catch {
		return null;
	}
}
function rememberProvider(p: Provider) {
	try {
		localStorage.setItem(LAST_PROVIDER, p);
	} catch {}
}
const neverChanges = () => () => {};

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
	const last = useSyncExternalStore(neverChanges, lastProvider, () => null);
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
					aria-label={`Continue with ${PROVIDERS[p]}${p === last ? ", last used" : ""}`}
					onClick={() => {
						setOpening(p);
						rememberProvider(p);
					}}
				>
					<ProviderIcon provider={p} />
					{pending && opening === p ? "Opening…" : `${alone ? "Continue with " : ""}${PROVIDERS[p]}`}
					{p === last ? <span className="last-used">Last used</span> : null}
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

type Props = {
	mode: Mode;
	next: string;
	byEmail: boolean;
	providers: Provider[];
	describedBy?: string;
	foot: ReactNode;
};

// Everything between the heading and the end of the form. The full pages (LoginForm) and the popup on the
// homepage (SignInPopup) put their own heading above it and their own way to switch below it.
export default function SignInFields({ mode, next, byEmail, providers, describedBy, foot }: Props) {
	const [email, setEmail] = useState(lastEmail);
	const withProviders = (mode === "login" || mode === "signup") && providers.length > 0;
	return (
		<>
			<input type="hidden" name="next" value={next} />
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
						onChange={(e) => {
							lastEmail = e.target.value;
							setEmail(lastEmail);
						}}
						aria-describedby={describedBy}
					/>
				</div>
			) : null}
			{byEmail && (mode === "login" || mode === "password") ? (
				<PasswordField isNew={mode === "password"} describedBy={describedBy} />
			) : null}
			{byEmail && mode === "login" ? (
				<Link className="login-forgot" href={`/forgot?next=${encodeURIComponent(next)}`}>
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
		</>
	);
}
