import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/siteUrl.ts";
import { stripe } from "@/lib/stripe.ts";
import { requireWorkspace } from "@/lib/workspaces.ts";

// Stripe's billing portal: change plan, update card, cancel, see invoices.
export async function POST(request: NextRequest) {
	const form = await request.formData();
	const ws = await requireWorkspace(String(form.get("ws") ?? ""));
	if (ws.role !== "owner" || !ws.stripe_customer_id) {
		return NextResponse.json({ error: "Only the owner can manage billing." }, { status: 403 });
	}
	const session = await stripe().billingPortal.sessions.create({
		customer: ws.stripe_customer_id,
		return_url: `${await siteUrl()}/w/${ws.id}/settings#plan`,
	});
	return NextResponse.redirect(session.url, { status: 303 });
}
