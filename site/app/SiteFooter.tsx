import BotLogo from "./BotLogo";
import { CONTACT_EMAIL } from "./content";
import "./public.css";

// Only links that lead somewhere. No social accounts or extra pages until they exist.
const COLUMNS: { title: string; links: [label: string, href: string][] }[] = [
	{
		title: "Product",
		links: [
			["What it checks", "/#checks"],
			["The bots", "/#personas"],
			["Install", "/#install"],
			["Pricing", "/#pricing"],
		],
	},
	{
		title: "Account",
		links: [
			["Log in", "/login"],
			["Sign up", "/signup"],
		],
	},
	{
		title: "Help",
		links: [
			["Contact us", `mailto:${CONTACT_EMAIL}`],
			["Report a problem", `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Problem with BotSpot")}`],
		],
	},
	{
		title: "Legal",
		links: [
			["Terms", "/terms"],
			["Privacy", "/privacy"],
		],
	},
];

export default function SiteFooter() {
	return (
		<footer className="site-foot">
			<div className="foot-inner">
				<div className="foot-about">
					<BotLogo href="/" label="BotSpot home" />
					<p>Bots that play your Roblox game like brand-new players and tell you where they get stuck.</p>
				</div>
				<nav className="foot-links" aria-label="Footer">
					{COLUMNS.map((c) => (
						<div key={c.title}>
							<h2>{c.title}</h2>
							<ul>
								{c.links.map(([label, href]) => (
									<li key={label}>
										<a href={href}>{label}</a>
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>
				<div className="foot-end">
					<p>© 2026 BotSpot</p>
					<p>BotSpot is an independent tool and isn&apos;t made by or affiliated with Roblox Corporation.</p>
				</div>
			</div>
		</footer>
	);
}
