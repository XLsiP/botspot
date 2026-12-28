const UNITS: [string, number][] = [
	["day", 86_400_000],
	["hour", 3_600_000],
	["minute", 60_000],
];

// "3 hours ago" for the last week, then the date. The server doesn't know the reader's time zone, and
// this way it doesn't matter.
export function ago(iso: string, now = Date.now()): string {
	const past = now - Date.parse(iso);
	if (past >= 7 * 86_400_000) return new Date(iso).toUTCString().slice(5, 16);
	for (const [unit, ms] of UNITS) {
		const n = Math.floor(past / ms);
		if (n > 0) return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
	}
	return "Just now";
}
