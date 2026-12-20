import Link from "next/link";
import { currentUser } from "@/lib/supabase/server.ts";
import { myWorkspaces, requireWorkspace } from "@/lib/workspaces.ts";

export default async function WorkspaceLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ ws: string }>;
}) {
	const { ws } = await params;
	const [current, all, user] = await Promise.all([requireWorkspace(ws), myWorkspaces(), currentUser()]);

	return (
		<div className="app">
			<header className="app-top">
				<Link className="wordmark" href="/">
					AI Playtester
				</Link>
				<nav aria-label="Workspace">
					<Link href={`/w/${current.id}`}>Reports</Link>
					<Link href={`/w/${current.id}/settings`}>Settings</Link>
				</nav>
				<div className="app-account">
					{all.length > 1 ? (
						<details className="switcher">
							<summary>{current.name}</summary>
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
						<span className="muted">{current.name}</span>
					)}
					<span className="muted small">{user?.email}</span>
					<form action="/auth/signout" method="post">
						<button type="submit" className="link-button">
							Sign out
						</button>
					</form>
				</div>
			</header>
			<main className="app-main">{children}</main>
		</div>
	);
}
