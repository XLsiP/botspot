"use server";

import { redirect } from "next/navigation";
import { emailSignInOn } from "@/lib/env.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { cleanEmail, isProvider, passwordProblem, savePasswordProblem, signInProblem, type Problem } from "@/lib/signIn.ts";
import { siteUrl } from "@/lib/siteUrl.ts";
import { createClient, currentUser } from "@/lib/supabase/server.ts";

type Page = "/login" | "/signup" | "/forgot" | "/password";

const at = (page: Page, next: string, query: Record<string, string> = {}) =>
	`${page}?${new URLSearchParams({ ...query, next })}`;
const fail = (page: Page, next: string, error: Problem): never => redirect(at(page, next, { error }));
const nextFrom = (form: FormData) => safeNext(String(form.get("next") ?? ""));

export async function signInWithProvider(provider: string, form: FormData) {
	const next = nextFrom(form);
	if (!isProvider(provider)) return fail("/login", next, "unfinished");
	const supabase = await createClient();
	// The client keeps a one-time code in a cookie, and the provider comes back to /auth/confirm?code=...
	const { data, error } = await supabase.auth.signInWithOAuth({
		provider,
		options: { redirectTo: `${await siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}` },
	});
	if (error || !data.url) return fail("/login", next, "down");
	redirect(data.url);
}

export async function signInWithPassword(form: FormData) {
	const next = nextFrom(form);
	if (!emailSignInOn()) redirect(at("/login", next));
	const email = cleanEmail(form.get("email"));
	if (!email) return fail("/login", next, "email");
	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password: String(form.get("password") ?? "") });
	if (error) return fail("/login", next, signInProblem(error));
	await supabase.rpc("accept_my_invites"); // join any team that invited this email
	redirect(next);
}

// Where the links in our emails lead: signed in, then on to choosing a password.
const emailReturn = async (next: string) =>
	`${await siteUrl()}/auth/confirm?${new URLSearchParams({ from: "email", next: at("/password", next) })}`;

// The account is made from the email alone, and the link proves the address is theirs before any password exists.
// Someone who already has an account gets a sign-in link, so this page never tells who has one.
export async function createAccount(form: FormData) {
	const next = nextFrom(form);
	if (!emailSignInOn()) redirect(at("/signup", next));
	const email = cleanEmail(form.get("email"));
	if (!email) return fail("/signup", next, "email");
	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: await emailReturn(next) } });
	if (error) return fail("/signup", next, error.status === 429 ? "too_many" : "send");
	redirect(at("/signup", next, { sent: "1" }));
}

export async function sendPasswordLink(form: FormData) {
	const next = nextFrom(form);
	if (!emailSignInOn()) redirect(at("/login", next));
	const email = cleanEmail(form.get("email"));
	if (!email) return fail("/forgot", next, "email");
	const supabase = await createClient();
	const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: await emailReturn(next) });
	if (error) return fail("/forgot", next, error.status === 429 ? "too_many" : "send");
	redirect(at("/forgot", next, { sent: "1" }));
}

export async function savePassword(form: FormData) {
	const next = nextFrom(form);
	if (!(await currentUser())) return fail("/login", next, "link");
	const password = String(form.get("password") ?? "");
	const problem = passwordProblem(password);
	if (problem) return fail("/password", next, problem);
	const supabase = await createClient();
	const { error } = await supabase.auth.updateUser({ password });
	if (error) return fail("/password", next, savePasswordProblem(error));
	// Whoever knew the old password is signed out everywhere else.
	const { error: others } = await supabase.auth.signOut({ scope: "others" });
	if (others) console.error("Signing out other sessions failed", others.message);
	redirect(next);
}
