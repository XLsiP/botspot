import type { NextConfig } from "next";

// Static export: the landing page is plain files, so it can be hosted anywhere (Vercel to start).
const nextConfig: NextConfig = {
	output: "export",
	images: { unoptimized: true },
};

export default nextConfig;
