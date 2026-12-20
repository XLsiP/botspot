import type { NextConfig } from "next";

// Runs on Vercel: the landing page is prerendered, accounts, billing and the upload API run on the server.
const nextConfig: NextConfig = {
	images: { unoptimized: true },
};

export default nextConfig;
