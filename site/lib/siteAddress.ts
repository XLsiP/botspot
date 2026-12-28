// The address someone is using the site at, such as https://botspothq.vercel.app. Taken from the request, because a
// host setting that still says localhost sends people to the wrong place after they sign in, with no error to see.
// Supabase only sends people back to addresses on its own list, so a made-up one gets nobody's sign-in.
export function siteAddress(headers: { get(name: string): string | null }, fallback: string): string {
	const first = (name: string) => headers.get(name)?.split(",")[0].trim().toLowerCase();
	const host = first("x-forwarded-host") || first("host");
	if (!host || !/^[a-z0-9.-]+(:\d{1,5})?$/.test(host)) return fallback;
	const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
	const proto = first("x-forwarded-proto") ?? (local ? "http" : "https");
	return `${proto === "http" ? "http" : "https"}://${host}`;
}
