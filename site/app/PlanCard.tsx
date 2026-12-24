import type { ReactNode } from "react";
import type { Plan } from "@/lib/plans.ts";
import { Mark } from "./Logo";

// One plan, used on the landing page and in Settings. `action` is the card's button (a link or a form).
export default function PlanCard({ plan, action }: { plan: Plan; action: ReactNode }) {
	return (
		<div className={`plan plan-${plan.id}`}>
			{plan.flag ? <p className="plan-flag">{plan.flag}</p> : null}
			<div className="plan-head">
				<p className="plan-brand">
					<Mark />
					BotSpot
				</p>
				<h3>{plan.name}</h3>
				<p className="plan-price">${plan.priceMonthly} / month</p>
				<p className="plan-blurb">{plan.blurb}</p>
			</div>
			<ul>
				{plan.features.map((f) => (
					<li key={f}>{f}</li>
				))}
			</ul>
			{action}
			<p className="plan-terms">{plan.terms}</p>
		</div>
	);
}
