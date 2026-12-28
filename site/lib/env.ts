// Reads settings at request time, so the landing page still builds without them.
// Names are listed in site/.env.example and docs/cloud-setup.md.

function need(name: string, value: string | undefined): string {
	if (!value) throw new Error(`Missing ${name}. See docs/cloud-setup.md.`);
	return value;
}

export const env = {
	supabaseUrl: () => need("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
	supabaseKey: () =>
		need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
	supabaseSecret: () => need("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
	stripeSecret: () => need("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY),
	stripeWebhookSecret: () => need("STRIPE_WEBHOOK_SECRET", process.env.STRIPE_WEBHOOK_SECRET),
	// Only for when a request doesn't say which address it came to: use siteUrl() in lib/siteUrl.ts.
	fallbackSiteUrl: () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

// Paid plans can be bought. Until Stripe is set up, the site says "Coming later" and Free includes uploads.
export function billingOn(): boolean {
	return Boolean(process.env.STRIPE_SECRET_KEY);
}

// Email and password sign-in needs its own email sender: Supabase's built-in one only reaches the project's own team.
export function emailSignInOn(): boolean {
	return process.env.EMAIL_SIGN_IN === "on";
}

export function cloudConfigured(): boolean {
	return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
