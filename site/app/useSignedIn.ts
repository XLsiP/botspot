import { useSyncExternalStore } from "react";
import { looksSignedIn } from "@/lib/signIn.ts";

// Signing in or out can happen in another tab, or before the Back button.
function subscribe(check: () => void) {
	window.addEventListener("focus", check);
	window.addEventListener("pageshow", check);
	return () => {
		window.removeEventListener("focus", check);
		window.removeEventListener("pageshow", check);
	};
}

// Read in the browser so the homepage can stay one static page for everyone. Only for choosing what to show.
export function useSignedIn(): boolean {
	return useSyncExternalStore(
		subscribe,
		() => looksSignedIn(document.cookie),
		() => false,
	);
}
