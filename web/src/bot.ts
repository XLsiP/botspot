// What each persona does next. Pure: takes what the bot knows, returns one action.
// Personas are behavior, not randomness. Each stands for a real kind of new player.

import type { Persona } from "./report.ts";

/** Keys a bot tries, grouped the way players think about them. */
export const CONTROL_GROUPS: Record<string, string[]> = {
	arrows: ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"],
	wasd: ["KeyD", "KeyA", "KeyW", "KeyS"],
	space: ["Space"],
	enter: ["Enter"],
	click: ["Click"],
};

/** Buttons a new player presses to get into the game. */
export const START_TEXT = /^\s*(play|start|begin|new game|continue|play again|retry|try again|next|tap to (start|play)|click to (start|play)|press start)\b/i;

/** Buttons a bot never presses: they leave the game or throw away progress. */
export const AVOID_TEXT = /\b(quit|exit|log ?out|sign ?out|delete|reset|buy|purchase|pay|share|tweet|subscribe)\b/i;

export type Controls = { forward?: string; back?: string; jump?: string; all: string[] };

/** Picks movement keys from the keys that changed the screen. */
export function controlsFrom(workingKeys: string[]): Controls {
	const first = (options: string[]) => options.find((k) => workingKeys.includes(k));
	return {
		forward: first(["ArrowRight", "KeyD"]),
		back: first(["ArrowLeft", "KeyA"]),
		jump: first(["Space", "ArrowUp", "KeyW"]),
		all: workingKeys.filter((k) => k !== "Click"),
	};
}

export type Action =
	| { type: "hold"; keys: string[]; ms: number; jumpAfterMs?: number }
	| { type: "click_canvas"; x: number; y: number }
	| { type: "click_button" }
	| { type: "wait"; ms: number };

export type BotState = {
	persona: Persona;
	controls: Controls;
	/** Seconds since the last progress. */
	idle: number;
	stallSeconds: number;
	/** 0 to 1, from a seeded generator, so a run can be replayed. */
	random: () => number;
};

/**
 * goal_seeker: a player who wants to get somewhere. Runs forward and jumps; when stuck, backs up and
 *   tries again with a different jump timing.
 * explorer: a curious player. Presses every control, clicks around, opens every menu button.
 * impatient: goal_seeker who quits sooner (gives up after one stall instead of two).
 */
export function nextAction(s: BotState): Action {
	const { controls: c, random } = s;
	if (c.all.length === 0) {
		return random() < 0.5 ? { type: "click_canvas", x: random(), y: random() } : { type: "wait", ms: 400 };
	}
	if (s.persona === "explorer") {
		const roll = random();
		if (roll < 0.12) return { type: "click_button" };
		if (roll < 0.25) return { type: "click_canvas", x: random(), y: random() };
		const key = c.all[Math.floor(random() * c.all.length)];
		return {
			type: "hold",
			keys: [key],
			ms: 200 + Math.floor(random() * 700),
			jumpAfterMs: c.jump && key !== c.jump && random() < 0.3 ? Math.floor(random() * 400) : undefined,
		};
	}
	// goal_seeker and impatient
	const forward = c.forward ?? c.all[0];
	const stuck = s.idle > s.stallSeconds / 2;
	if (stuck && c.back && random() < 0.25) {
		return { type: "hold", keys: [c.back], ms: 300 + Math.floor(random() * 500) };
	}
	if (random() < 0.08) return { type: "click_button" };
	return {
		type: "hold",
		keys: [forward],
		ms: 500 + Math.floor(random() * 400),
		jumpAfterMs: c.jump && c.jump !== forward && random() < 0.6 ? Math.floor(random() * 500) : undefined,
	};
}

/** Seconds without progress after which this persona quits. */
export function giveUpSeconds(persona: Persona, stallSeconds: number): number {
	return persona === "impatient" ? stallSeconds : stallSeconds * 2;
}

/** Small seeded generator (mulberry32), so the same seed plays the same run. */
export function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
