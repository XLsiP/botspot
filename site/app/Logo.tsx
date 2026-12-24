// The BotSpot mark: a capital B turned on its side, so its two bumps become a bot's head and its two
// holes become the eyes, looking off to one side at something. Drawn in currentColor.
const HEAD_PATH =
	"M8 40A21 21 0 0 1 46.64 28.61A4 4 0 0 0 53.36 28.61A21 21 0 0 1 92 40V72A12 12 0 0 1 80 84H20A12 12 0 0 1 8 72Z";
export const MARK_PATH =
	HEAD_PATH +
	"M23 52a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM64 52a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z";

export function Mark({ className }: { className?: string }) {
	return (
		<svg className={className ? `mark ${className}` : "mark"} viewBox="8 19 84 65" aria-hidden="true">
			<path d={MARK_PATH} fill="currentColor" fillRule="evenodd" />
		</svg>
	);
}

// The bot with legs and separate eyes, for the places where it moves. The legs stay folded away until
// something adds .has-legs (globals.css).
export function Bot() {
	return (
		<svg className="mark" viewBox="8 19 84 65" aria-hidden="true">
			<g fill="currentColor">
				<rect className="bot-leg" x="24" y="76" width="16" height="25" rx="6" />
				<rect className="bot-leg" x="60" y="76" width="16" height="25" rx="6" />
				<path d={HEAD_PATH} />
			</g>
			<g className="bot-eyes">
				<circle cx="33" cy="52" r="10" />
				<circle cx="74" cy="52" r="10" />
			</g>
		</svg>
	);
}

// Still version, for places that aren't a link home. The moving one is BotLogo.tsx.
export function Wordmark() {
	return (
		<span className="wordmark">
			<Mark />
			BotSpot
		</span>
	);
}
