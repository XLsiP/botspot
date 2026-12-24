import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cloudConfigured } from "@/lib/env.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import { safeNext } from "@/lib/safeNext.ts";
import BotLogo from "../BotLogo";
import { Bot, Mark } from "../Logo";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in to BotSpot" };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
	const { next, sent, error } = await searchParams;
	const ready = cloudConfigured();
	if (ready && (await currentUser())) redirect(safeNext(next));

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
							Accounts aren&apos;t set up on this copy of the site yet (see docs/cloud-setup.md).
						</p>
					</>
				) : sent ? (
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
							We sent you a sign-in link. It works once and expires in an hour.
						</p>
						<Link className="button secondary" href={`/login?next=${encodeURIComponent(safeNext(next))}`}>
							Use a different email
						</Link>
					</>
				) : (
					<>
						<h1>Hello there, human</h1>
						<LoginForm next={safeNext(next)} error={error} />
					</>
				)}
			</main>
		</div>
	);
}
