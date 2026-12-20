import "server-only";
import Stripe from "stripe";
import { env } from "./env.ts";

let client: Stripe | null = null;

export function stripe(): Stripe {
	client ??= new Stripe(env.stripeSecret());
	return client;
}

export function priceFor(plan: "pro" | "studio"): string {
	const id = plan === "pro" ? process.env.STRIPE_PRICE_PRO : process.env.STRIPE_PRICE_STUDIO;
	if (!id) throw new Error(`Missing STRIPE_PRICE_${plan.toUpperCase()}. See docs/cloud-setup.md.`);
	return id;
}
