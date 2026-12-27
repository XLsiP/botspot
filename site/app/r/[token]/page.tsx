import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import BotLogo from "../../BotLogo";
import ReportView, { ReportHead, type ReportFacts } from "../../w/[ws]/reports/[id]/ReportView.tsx";
import { readable } from "@/lib/readable.ts";
import { isShareToken } from "@/lib/share.ts";
import { createAdminClient } from "@/lib/supabase/admin.ts";
import { flatLines } from "@/lib/upload.ts";

type Shared = ReportFacts & { summary: string[] };

// The one place a report is read without signing in. The link's code is the permission, and only the
// columns below leave the database: never the space, who uploaded it, or the full data.
const sharedReport = cache(async (token: string): Promise<Shared> => {
	if (!isShareToken(token)) notFound();
	const { data, error } = await createAdminClient()
		.from("report_shares")
		.select("reports(platform, game, summary, duration_seconds, bot_count, created_at)")
		.eq("token", token)
		.maybeSingle();
	if (error) throw new Error(`Could not load a shared report: ${error.message}`);
	const report = data?.reports as unknown as Shared | undefined;
	if (!report) notFound();
	// Uploads from before line breaks were removed can still hold them.
	return { ...report, summary: flatLines(report.summary) };
});

// Chat apps show this as the preview under the link.
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
	const r = await sharedReport((await params).token);
	const title = `${r.game}: BotSpot report`;
	const description = readable(r.summary, r.game).verdict;
	return {
		title,
		description,
		openGraph: { title, description, siteName: "BotSpot", type: "article" },
		robots: { index: false, follow: false },
		referrer: "no-referrer",
	};
}

export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
	const r = await sharedReport((await params).token);
	return (
		<div className="shared">
			<header>
				<BotLogo href="/" label="BotSpot home" />
			</header>
			<main className="panel">
				<div className="doc">
					<ReportHead r={r} />
					<ReportView report={readable(r.summary, r.game)} lines={r.summary} />
				</div>
			</main>
			<footer>
				<p>BotSpot&apos;s bots play a game like brand-new players and report where they got stuck.</p>
				<a className="button secondary small" href="/">
					Test your own game
				</a>
			</footer>
		</div>
	);
}
