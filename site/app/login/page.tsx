import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cloudConfigured } from "@/lib/env.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { Mark, Wordmark } from "../Logo";
import { sendSignInLink } from "./actions.ts";

export const metadata: Metadata = { title: "Sign in to BotSpot" };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
	const { next, sent, error } = await searchParams;
	const ready = cloudConfigured();
	if (ready && (await currentUser())) redirect(safeNext(next));

	return (
		<div className="login">
			<header className="login-top">
				<Link href="/" aria-label="BotSpot home">
					<Wordmark />
				</Link>
			</header>
			<main className="login-main">
				<Mark className="login-mark" />
				{!ready ? (
					<>
						<h1>Sign in to BotSpot</h1>
						<p className="login-text">
							Accounts aren&apos;t set up on this copy of the site yet (see docs/cloud-setup.md).
						</p>
					</>
				) : sent ? (
					<>
						<h1>Check your email</h1>
						<p className="login-text" role="status">
							We sent you a sign-in link. It works once and expires in an hour.
						</p>
						<Link className="button secondary" href={`/login?next=${encodeURIComponent(safeNext(next))}`}>
							Use a different email
						</Link>
					</>
				) : (
					<>
						<h1>Sign in to BotSpot</h1>
						<form action={sendSignInLink} className="login-form">
							<input type="hidden" name="next" value={safeNext(next)} />
							<label htmlFor="email">Email</label>
							<input
								id="email"
								name="email"
								type="email"
								autoComplete="email"
								required
								aria-describedby={error ? "login-error" : undefined}
							/>
							{error ? (
								<p id="login-error" className="form-error" role="alert">
									{error}
								</p>
							) : null}
							<button className="button" type="submit">
								Email me a sign-in link
							</button>
						</form>
						<p className="login-foot">New to BotSpot? The same link makes you a free account. No password needed.</p>
					</>
				)}
			</main>
			<aside className="login-art">
				<p>
					Played first by{" "}
					<span className="badge">
						<Mark />
						BotSpot
					</span>
				</p>
			</aside>
		</div>
	);
}
