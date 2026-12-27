import Link from "next/link";
import { Mark } from "../../Logo";

export default function LinkEnded() {
	return (
		<main className="lost">
			<Mark />
			<h1>This link doesn&apos;t work</h1>
			<p className="muted">
				The report may have been deleted, or its owner stopped sharing it. Ask whoever sent it for a new link.
			</p>
			<Link className="button secondary" href="/">
				See what BotSpot does
			</Link>
		</main>
	);
}
