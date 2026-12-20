import type { PlanId } from "./plans.ts";

// Turns a Stripe subscription into the billing columns of a workspace. Pure, so it's unit tested.
// priceIds maps Stripe price ids to plans (from STRIPE_PRICE_PRO / STRIPE_PRICE_STUDIO).

export type SubscriptionLike = {
	id: string;
	status: string;
	customer: string | { id: string };
	metadata?: Record<string, string> | null;
	items: { data: { price: { id: string }; current_period_end?: number | null }[] };
};

export type WorkspaceBilling = {
	plan: PlanId;
	stripe_customer_id: string;
	stripe_subscription_id: string;
	subscription_status: string;
	current_period_end: string | null;
};

export function billingFromSubscription(
	sub: SubscriptionLike,
	priceIds: Record<string, PlanId>,
): WorkspaceBilling {
	const item = sub.items.data[0];
	const plan = item ? (priceIds[item.price.id] ?? "free") : "free";
	const ended = sub.status === "canceled" || sub.status === "incomplete_expired";
	const end = item?.current_period_end;
	return {
		plan: ended ? "free" : plan,
		stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
		stripe_subscription_id: sub.id,
		subscription_status: sub.status,
		current_period_end: typeof end === "number" ? new Date(end * 1000).toISOString() : null,
	};
}

export function priceIdsFromEnv(env: Record<string, string | undefined>): Record<string, PlanId> {
	const map: Record<string, PlanId> = {};
	if (env.STRIPE_PRICE_PRO) map[env.STRIPE_PRICE_PRO] = "pro";
	if (env.STRIPE_PRICE_STUDIO) map[env.STRIPE_PRICE_STUDIO] = "studio";
	return map;
}
