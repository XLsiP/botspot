import { CONTACT_EMAIL } from "./content";

export default function LegalLinks() {
	return (
		<nav className="legal-links" aria-label="Privacy, terms and contact">
			<a href="/privacy">Privacy</a>
			<a href="/terms">Terms</a>
			<a href={`mailto:${CONTACT_EMAIL}`}>Contact</a>
		</nav>
	);
}
