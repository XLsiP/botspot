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
	siteUrl: () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

export function cloudConfigured(): boolean {
	return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
