import type Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { billingFromSubscription, priceIdsFromEnv } from "@/lib/billing.ts";
import { env } from "@/lib/env.ts";
import { stripe } from "@/lib/stripe.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";

// Stripe calls this when a subscription starts, changes or ends. It's the only place a workspace's
// plan changes. Events: checkout.session.completed, customer.subscription.created/updated/deleted.
export async function POST(request: NextRequest) {
	const body = await request.text();
	let event: Stripe.Event;
	try {
		event = stripe().webhooks.constructEvent(body, request.headers.get("stripe-signature") ?? "", env.stripeWebhookSecret());
	} catch {
		return NextResponse.json({ error: "Bad signature." }, { status: 400 });
	}

	let subscription: Stripe.Subscription | null = null;
	if (event.type === "checkout.session.completed") {
		const s = event.data.object;
		if (s.mode === "subscription" && s.subscription) {
			const id = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
			subscription = await stripe().subscriptions.retrieve(id);
		}
	} else if (
		event.type === "customer.subscription.created" ||
		event.type === "customer.subscription.updated" ||
		event.type === "customer.subscription.deleted"
	) {
		// Re-read it so events arriving out of order can't write a stale status.
		subscription = await stripe().subscriptions.retrieve(event.data.object.id);
	}
	if (!subscription) return NextResponse.json({ received: true });

	const billing = billingFromSubscription(subscription, priceIdsFromEnv(process.env));
	const admin = createAdminClient();
	const wsId = subscription.metadata?.workspace_id;
	const match = wsId
		? admin.from("workspaces").update(billing).eq("id", wsId)
		: admin.from("workspaces").update(billing).eq("stripe_customer_id", billing.stripe_customer_id);
	const { error } = await match;
	if (error) {
		// 500 makes Stripe retry, so a database hiccup doesn't lose a payment.
		console.error("stripe webhook: could not update workspace", error.message);
		return NextResponse.json({ error: "Could not save the subscription." }, { status: 500 });
	}
	return NextResponse.json({ received: true });
}
