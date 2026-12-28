"use client";

import { useRef, useState } from "react";
import { cloudConfigured } from "@/lib/env.ts";
import { DOWNLOAD_URL } from "./content";
import SignInPopup, { loadSignInOptions } from "./SignInPopup";
import { useSignedIn } from "./useSignedIn";

// A link to /download, which sends signed-out visitors to /login. With JavaScript they get a small popup over
// the page instead. Without accounts set up, it's a link to the file.
export default function DownloadButton() {
	const signedIn = useSignedIn();
	const [open, setOpen] = useState(false);
	const link = useRef<HTMLAnchorElement>(null);

	if (!cloudConfigured()) {
		return (
			<a className="button" href={DOWNLOAD_URL} download>
				Download the plugin
			</a>
		);
	}

	// Ask early, so the popup is usually complete when it opens. A failure here is dealt with if it opens.
	const prepare = () => {
		if (!signedIn) loadSignInOptions().catch(() => {});
	};
	return (
		<>
			<a
				ref={link}
				className="button"
				href="/download"
				aria-haspopup={signedIn ? undefined : "dialog"}
				onPointerEnter={prepare}
				onFocus={prepare}
				onClick={(e) => {
					if (signedIn || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
					e.preventDefault();
					setOpen(true);
				}}
			>
				Download the plugin
			</a>
			{open ? (
				<SignInPopup
					next="/download"
					onClose={() => {
						setOpen(false);
						link.current?.focus({ preventScroll: true });
					}}
				/>
			) : null}
		</>
	);
}
