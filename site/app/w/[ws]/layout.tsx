import Link from "next/link";
import { currentUser } from "@/lib/supabase/server.ts";
import { gameNames, myWorkspaces, requireWorkspace } from "@/lib/workspaces.ts";
import { Wordmark } from "../../Logo";
import SideNav from "./SideNav.tsx";

export default async function WorkspaceLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ ws: string }>;
}) {
	const { ws } = await params;
	const [current, all, user, games] = await Promise.all([
		requireWorkspace(ws),
		myWorkspaces(),
		currentUser(),
		gameNames(ws),
	]);
	const planLabel = `${current.effective.name} plan`;

	return (
		<div className="app">
			<header className="side">
				<Link href="/" aria-label="BotSpot home">
					<Wordmark />
				</Link>
				{all.length > 1 ? (
					<details className="switcher">
						<summary>
							<span className="clip">{current.name}</span>
							<span className="muted">{planLabel}</span>
						</summary>
						<ul>
							{all.map((w) => (
								<li key={w.id}>
									<Link href={`/w/${w.id}`} aria-current={w.id === current.id ? "page" : undefined}>
										{w.name}
									</Link>
								</li>
							))}
						</ul>
					</details>
				) : (
					<p className="space">
						<span className="clip">{current.name}</span>
						<span className="muted">{planLabel}</span>
					</p>
				)}
				<SideNav ws={current.id} games={games} />
				<div className="side-account">
					<span className="clip">{user?.email}</span>
					<form action="/auth/signout" method="post">
						<button type="submit" className="link-button">
							Sign out
						</button>
					</form>
				</div>
			</header>
			<main className="panel">{children}</main>
		</div>
	);
}
