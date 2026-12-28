import { NextResponse, type NextRequest } from "next/server";
import { isPaidPlan } from "@/lib/plans.ts";
import { siteUrl } from "@/lib/siteUrl.ts";
import { priceFor, stripe } from "@/lib/stripe.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";
import { currentUser } from "@/lib/supabase/server.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

// Starts Stripe Checkout for one workspace. The webhook, not this redirect, turns the plan on.
export async function POST(request: NextRequest) {
	const form = await request.formData();
	const plan = String(form.get("plan") ?? "");
	const ws = await requireWorkspace(String(form.get("ws") ?? ""));
	const user = await currentUser();
	if (!user || ws.role !== "owner" || !isPaidPlan(plan)) {
		return NextResponse.json({ error: "Only the owner can choose a plan." }, { status: 403 });
	}

	let customer = ws.stripe_customer_id;
	if (!customer) {
		const c = await stripe().customers.create({ email: user.email, metadata: { workspace_id: ws.id } });
		customer = c.id;
		const { error } = await createAdminClient()
			.from("workspaces")
			.update({ stripe_customer_id: customer })
			.eq("id", ws.id);
		if (error) throw new Error(`Could not save the Stripe customer: ${error.message}`);
	}

	const session = await stripe().checkout.sessions.create({
		mode: "subscription",
		customer,
		client_reference_id: ws.id,
		line_items: [{ price: priceFor(plan), quantity: 1 }],
		subscription_data: { metadata: { workspace_id: ws.id } },
		allow_promotion_codes: true,
		success_url: `${await siteUrl()}/w/${ws.id}/settings?billing=success#plan`,
		cancel_url: `${await siteUrl()}/w/${ws.id}/settings#plan`,
	});
	if (!session.url) throw new Error("Stripe did not return a checkout link.");
	return NextResponse.redirect(session.url, { status: 303 });
}
