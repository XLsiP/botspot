import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cloudConfigured } from "@/lib/env.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { sendSignInLink } from "./actions.ts";

export const metadata: Metadata = { title: "Sign in · AI Playtester" };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
	const { next, sent, error } = await searchParams;
	if (!cloudConfigured()) {
		return (
			<main className="narrow">
				<h1 className="page-title">Sign in</h1>
				<p className="muted">Accounts aren&apos;t set up on this copy of the site yet (see docs/cloud-setup.md).</p>
			</main>
		);
	}
	if (await currentUser()) redirect(safeNext(next));

	return (
		<main className="narrow">
			<a className="wordmark" href="/">
				AI Playtester
			</a>
			<h1 className="page-title">Sign in or create an account</h1>
			{sent ? (
				<p className="notice">
					Check your email for a sign-in link. It works once and expires in an hour.
				</p>
			) : (
				<form action={sendSignInLink} className="stack-form">
					<input type="hidden" name="next" value={safeNext(next)} />
					<label htmlFor="email">Email</label>
					<input id="email" name="email" type="email" autoComplete="email" required />
					<button className="button" type="submit">
						Email me a sign-in link
					</button>
					{error ? <p className="form-error">{error}</p> : null}
					<p className="muted small">No password. New emails get a free account.</p>
				</form>
			)}
		</main>
	);
}
