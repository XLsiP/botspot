import type { NextConfig } from "next";

// Runs on Vercel: the landing page is prerendered, accounts, billing and the upload API run on the server.
const nextConfig: NextConfig = {
	images: { unoptimized: true },
	// Pictures and videos get a new file name when they change, so browsers can keep them.
	// Fewer repeat downloads means less of the free plan's monthly data used.
	headers: async () =>
		["/video/:file*", "/art/:file*"].map((source) => ({
			source,
			headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
		})),
};

export default nextConfig;
