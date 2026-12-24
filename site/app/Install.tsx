import { DOWNLOAD_URL, FOUND, INSTALL } from "./content";
import { Mark } from "./Logo";

// Drawn copies of what each step looks like in Studio (tab names from Studio's toolbar, button names
// from plugin/src/init.server.luau). Decoration only: the step's own text says the same thing.
function Tabs() {
	return (
		<div className="studio-tabs">
			{["UI", "Script", "Model", "Plugins"].map((t) => (
				<span key={t} className={t === "Plugins" ? "is-on" : undefined}>
					{t}
				</span>
			))}
		</div>
	);
}

function Pointer() {
	return (
		<svg className="pointer" viewBox="0 0 20 24">
			<path d="M2 1.5v17l4.6-4.1 2.9 6.8 3.3-1.4-2.9-6.7h6.3z" fill="#fff" stroke="#101113" strokeWidth="1.6" />
		</svg>
	);
}

function PluginFile() {
	return (
		<div className="plugin-file">
			<Mark />
			<span>BotSpot.rbxm</span>
		</div>
	);
}

const PICTURES = [
	<PluginFile key="file" />,
	<div key="folder" className="studio">
		<Tabs />
		<div className="studio-tools">
			<span className="studio-tool is-target">
				<svg viewBox="0 0 24 20">
					<path d="M2 4a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />
				</svg>
				Plugins Folder
				<Pointer />
			</span>
		</div>
		<div className="folder">
			<p>Plugins</p>
			<PluginFile />
		</div>
	</div>,
	<div key="run" className="studio">
		<Tabs />
		<div className="studio-tools">
			<span className="studio-tool is-target">
				Run bots
				<Pointer />
			</span>
			<span className="studio-tool">Upload report</span>
		</div>
		<div className="studio-output">
			<p>Output</p>
			{FOUND.flatMap((f) => f.lines).map((l) => (
				<code key={l}>{l}</code>
			))}
		</div>
	</div>,
];

export default function Install() {
	return (
		<section className="section install" id="install" aria-labelledby="install-title">
			<h2 id="install-title">Install in two minutes</h2>
			<ol className="steps">
				{INSTALL.map((s, i) => (
					<li key={s.title} className="step">
						<div className="step-text">
							<span className="step-n" aria-hidden="true">
								{i + 1}
							</span>
							<h3>{s.title}</h3>
							<p>{s.body}</p>
							{i === 0 && (
								<a className="button" href={DOWNLOAD_URL} download>
									Download the plugin
								</a>
							)}
						</div>
						<div className="step-picture" aria-hidden="true">
							{PICTURES[i]}
						</div>
					</li>
				))}
			</ol>
		</section>
	);
}
