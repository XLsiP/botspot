import Link from "next/link";
import { redirect } from "next/navigation";
import { cloudConfigured, emailSignInOn } from "@/lib/env.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { problemText } from "@/lib/signIn.ts";
import { signInProviders } from "@/lib/supabase/providers.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import BotLogo from "../BotLogo";
import { Bot, Mark } from "../Logo";
import LoginForm from "./LoginForm";
import type { Mode } from "./SignInFields";

export type Search = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function CheckEmail({ mode, next }: { mode: Mode; next: string }) {
	return (
		<>
			<div className="mail" aria-hidden="true">
				<Bot />
				<svg className="mail-front" viewBox="0 0 160 100">
					<rect width="160" height="100" rx="12" fill="#f4f3ef" />
					<path d="M5 6l66 51a15 15 0 0 0 18 0l66-51" fill="none" stroke="#c9cacd" strokeWidth="4" />
				</svg>
			</div>
			<h1>Check your email</h1>
			<p className="login-text" role="status">
				{mode === "forgot"
					? "If that email has an account, a link to choose a new password is on its way."
					: "We sent you a link. Open it to choose a password and finish your account."}{" "}
				It works once and expires in an hour. Not there? Look in spam.
			</p>
			<Link className="button secondary" href={`/${mode}?next=${encodeURIComponent(next)}`}>
				Use a different email
			</Link>
		</>
	);
}

// Sign in, create account, forgot password and choose a password share one page and one form.
export default async function SignInPage({ mode, searchParams }: Search & { mode: Mode }) {
	const search = await searchParams;
	const next = safeNext(one(search.next));
	const ready = cloudConfigured();
	const byEmail = emailSignInOn();
	const user = ready ? await currentUser() : null;
	if (ready && mode === "password" && !user) redirect(`/login?next=${encodeURIComponent(next)}`);
	if (user && mode !== "password") redirect(next);
	if (ready && mode === "forgot" && !byEmail) redirect(`/login?next=${encodeURIComponent(next)}`);
	const sent = byEmail && one(search.sent) && (mode === "signup" || mode === "forgot");
	const providers = ready && !sent && (mode === "login" || mode === "signup") ? await signInProviders() : [];

	return (
		<div className="login">
			<header className="login-top">
				<BotLogo href="/" label="BotSpot home" />
			</header>
			<main className="login-main">
				{!ready ? (
					<>
						<Mark className="login-mark" />
						<h1>Sign in to BotSpot</h1>
						<p className="login-text">
							Accounts aren&apos;t open yet. You can still download the plugin and run the bots without one.
						</p>
					</>
				) : sent ? (
					<CheckEmail mode={mode} next={next} />
				) : (
					<LoginForm
						key={mode}
						mode={mode}
						next={next}
						error={problemText(one(search.error))}
						byEmail={byEmail || mode === "password"}
						providers={providers}
					/>
				)}
			</main>
		</div>
	);
}
