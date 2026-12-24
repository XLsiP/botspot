import Link from "next/link";
import { Mark } from "./Logo";

export default function NotFound() {
	return (
		<main className="lost">
			<Mark />
			<h1>Nothing at this address</h1>
			<p className="muted">The page may have moved, or it belongs to an account you aren&apos;t signed in to.</p>
			<div className="actions">
				<Link className="button" href="/dashboard">
					Open your reports
				</Link>
				<Link className="button secondary" href="/">
					Go to the home page
				</Link>
			</div>
		</main>
	);
}
