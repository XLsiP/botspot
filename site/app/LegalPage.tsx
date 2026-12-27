import type { ReactNode } from "react";
import BotLogo from "./BotLogo";
import { LEGAL_UPDATED } from "./content";
import LegalLinks from "./LegalLinks";

// The frame around the privacy and terms pages: plain reading text, nothing else.
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div className="legal">
			<header>
				<BotLogo href="/" label="BotSpot home" />
			</header>
			<main>
				<h1>{title}</h1>
				<p className="legal-date">Last updated {LEGAL_UPDATED}</p>
				{children}
			</main>
			<footer>
				<LegalLinks />
			</footer>
		</div>
	);
}
