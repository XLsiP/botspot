"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env.ts";
import { safeNext } from "@/lib/safeNext.ts";
import { createClient } from "@/lib/supabase/server.ts";

export async function sendSignInLink(form: FormData) {
	const email = String(form.get("email") ?? "").trim().toLowerCase();
	const next = safeNext(String(form.get("next") ?? ""));
	const login = (q: string) => `/login?${q}&next=${encodeURIComponent(next)}`;
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
		redirect(login(`error=${encodeURIComponent("Enter a valid email address.")}`));
	}
	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithOtp({
		email,
		options: { emailRedirectTo: `${env.siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}` },
	});
	if (error) redirect(login(`error=${encodeURIComponent("Couldn't send the link. Try again in a minute.")}`));
	redirect(login("sent=1"));
}
