"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "../../icons";

// The sidebar's links. A client component only because the current page decides what's highlighted.
export default function SideNav({ ws, games }: { ws: string; games: string[] }) {
	const path = usePathname();
	const home = `/w/${ws}`;
	const asked = useSearchParams().get("game");
	const game = path === home && asked && games.includes(asked) ? asked : null;
	const inReports = path.startsWith(`${home}/reports/`) || path === `${home}/compare`;
	// "page" is this very link, "true" is a page inside it.
	const item = (current: boolean | "true", className = "side-item") => ({
		className: current ? `${className} is-current` : className,
		"aria-current": current === true ? ("page" as const) : current || undefined,
	});

	return (
		<>
			<nav className="side-group side-main" aria-label="Workspace">
				<Link href={`${home}/download`} {...item(path === `${home}/download`, "side-item side-download")}>
					<Icon name="download" />
					Download
				</Link>
				<Link href={home} {...item(path === home && !game)}>
					<Icon name="overview" />
					Overview
				</Link>
				<Link href={`${home}/reports`} {...item(inReports ? "true" : path === `${home}/reports`)}>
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
						<Link key={g} href={`${home}?game=${encodeURIComponent(g)}`} {...item(game === g)}>
							<Icon name="game" />
							<span className="clip">{g}</span>
						</Link>
					))}
				</nav>
			) : null}
		</>
	);
}
