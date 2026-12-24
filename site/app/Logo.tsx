// The BotSpot mark: a capital B turned on its side, so its two bumps become a bot's head and its two
// holes become the eyes, looking off to one side at something. Drawn in currentColor.
export const MARK_PATH =
	"M8 40A21 21 0 0 1 46.64 28.61A4 4 0 0 0 53.36 28.61A21 21 0 0 1 92 40V72A12 12 0 0 1 80 84H20A12 12 0 0 1 8 72Z" +
	"M23 52a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM64 52a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z";

export function Mark({ className }: { className?: string }) {
	return (
		<svg className={className ? `mark ${className}` : "mark"} viewBox="8 19 84 65" aria-hidden="true">
			<path d={MARK_PATH} fill="currentColor" fillRule="evenodd" />
		</svg>
	);
}

export function Wordmark() {
	return (
		<span className="wordmark">
			<Mark />
			BotSpot
		</span>
	);
}
