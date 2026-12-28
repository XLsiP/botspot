// Plans and what each one allows. Prices are shown on the landing page; the Stripe price ids that
// charge for them come from env (STRIPE_PRICE_PRO, STRIPE_PRICE_STUDIO). Change prices here AND in Stripe.

export type PlanId = "free" | "pro" | "studio";

export type Plan = {
	id: PlanId;
	name: string;
	priceMonthly: number;
	blurb: string;
	features: string[];
	// Short tab on the card's corner, only where there is a fact worth flagging.
	flag?: string;
	// Small print under the button.
	terms: string;
	cloudReports: boolean;
	seats: number;
	// Most reports a space can hold. No number means no cap.
	maxReports?: number;
};

export const PLANS: Record<PlanId, Plan> = {
	free: {
		id: "free",
		name: "Free",
		priceMonthly: 0,
		blurb: "For trying it on your own game.",
		features: ["Unlimited bot runs in Studio and the browser", "Reports in your Output window and saved in your place"],
		flag: "No card needed",
		terms: "Reports stay with your place.",
		cloudReports: false,
		seats: 1,
	},
	pro: {
		id: "pro",
		name: "Pro",
		priceMonthly: 12,
		blurb: "For a solo developer shipping updates.",
		features: [
			"Everything in Free",
			"Upload reports to your account",
			"Full report history for every game",
		],
		terms: "Billed monthly. Cancel any time from Settings.",
		cloudReports: true,
		seats: 1,
	},
	studio: {
		id: "studio",
		name: "Studio",
		priceMonthly: 29,
		blurb: "For a small team working on the same games.",
		features: ["Everything in Pro", "A shared team space for up to 5 people", "Everyone sees every upload"],
		flag: "Up to 5 people",
		terms: "One price for the whole team, billed monthly. Cancel any time from Settings.",
		cloudReports: true,
		seats: 5,
	},
};

// What Free includes while paid plans can't be bought yet (billingOn() in lib/env.ts is false).
// The cap keeps the free database (500 MB) from filling up.
export const FREE_FOR_NOW: Plan = {
	...PLANS.free,
	features: [...PLANS.free.features, "Upload up to 30 reports to your account"],
	flag: undefined,
	terms: "Downloading asks for a free account. No card needed.",
	cloudReports: true,
	maxReports: 30,
};

export function shownPlans(billing: boolean): Plan[] {
	return [billing ? PLANS.free : FREE_FOR_NOW, PLANS.pro, PLANS.studio];
}

// Stripe statuses that keep a paid plan's features on. past_due keeps them during Stripe's retries.
const PAID_STATUSES = new Set(["active", "trialing", "past_due"]);

export function effectivePlan(ws: { plan: string; subscription_status: string | null }, billing: boolean): Plan {
	if (ws.plan === "pro" || ws.plan === "studio") {
		if (ws.subscription_status && PAID_STATUSES.has(ws.subscription_status)) return PLANS[ws.plan];
	}
	return billing ? PLANS.free : FREE_FOR_NOW;
}

export function isPaidPlan(id: string): id is "pro" | "studio" {
	return id === "pro" || id === "studio";
}
