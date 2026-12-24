"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "../../icons";

// The sidebar's links. A client component only because the current page decides what's highlighted.
export default function SideNav({ ws, games }: { ws: string; games: string[] }) {
	const path = usePathname();
	const game = useSearchParams().get("game");
	const home = `/w/${ws}`;
	const item = (current: boolean) => ({
		className: current ? "side-item is-current" : "side-item",
		"aria-current": current ? ("page" as const) : undefined,
	});

	return (
		<>
			<nav className="side-group" aria-label="Workspace">
				<Link href={home} {...item(path === home && !game)}>
					<Icon name="reports" />
					Reports
				</Link>
				<Link href={`${home}/settings`} {...item(path === `${home}/settings`)}>
					<Icon name="settings" />
					Settings
				</Link>
			</nav>
			{games.length > 0 ? (
				<nav className="side-group side-games" aria-label="Games">
					<span className="side-label">Games</span>
					{games.map((g) => (
						<Link key={g} href={`${home}?game=${encodeURIComponent(g)}`} {...item(path === home && game === g)}>
							<Icon name="game" />
							<span className="clip">{g}</span>
						</Link>
					))}
				</nav>
			) : null}
		</>
	);
}
