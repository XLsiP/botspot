// Small line icons for the signed-in app, drawn on a 16 px grid in currentColor.
const PATHS = {
	download: "M8 2.5V10M4.8 7L8 10.2L11.2 7M3 13.5h10",
	overview: "M2.5 2.5H7v6H2.5zM9 2.5h4.5V6H9zM9 8h4.5v5.5H9zM2.5 10.5H7v3H2.5z",
	reports: "M4 2.5h5l3 3v8H4zM9 2.5v3h3M6 8.5h4M6 11h4",
	settings: "M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6M8.5 5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M4.5 11a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0",
	key: "M7.2 8.8L13.5 2.5M11 5l2 2M2.5 10.8a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0",
	game: "M8 2l5.2 3v6L8 14l-5.2-3V5zM2.8 5L8 8l5.2-3M8 8v6",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
	return (
		<svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d={PATHS[name]} />
		</svg>
	);
}
