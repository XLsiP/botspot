// How a bot "sees": small grayscale thumbnails of the page. Pure helpers plus one decoder page.

import type { Browser, Page } from "playwright";

export const THUMB_W = 128;
export const THUMB_H = 72;

/** Grayscale THUMB_W x THUMB_H, 0 to 255, row by row. */
export type Thumb = number[];

/** Pixels whose brightness moved by more than a little (JPEG noise is below this). */
export function changedPixels(a: Thumb, b: Thumb): number {
	let n = 0;
	const len = Math.min(a.length, b.length);
	for (let i = 0; i < len; i++) if (Math.abs(a[i] - b[i]) > 12) n++;
	return n;
}

const GRID_W = 32;
const GRID_H = 18;

/** Average brightness of each 4x4 cell, 32x18 cells. */
function cells(t: Thumb): number[] {
	const cw = THUMB_W / GRID_W;
	const ch = THUMB_H / GRID_H;
	const out: number[] = [];
	for (let gy = 0; gy < GRID_H; gy++) {
		for (let gx = 0; gx < GRID_W; gx++) {
			let sum = 0;
			for (let y = gy * ch; y < (gy + 1) * ch; y++) {
				for (let x = gx * cw; x < (gx + 1) * cw; x++) sum += t[y * THUMB_W + x] ?? 0;
			}
			out.push(sum / (cw * ch));
		}
	}
	return out;
}

/**
 * Cells that change while nobody touches anything (water, particles, a spinning coin). They are left
 * out of fingerprints so background motion isn't mistaken for progress.
 */
export function idleMask(frames: Thumb[]): boolean[] {
	const grids = frames.map(cells);
	return grids[0]?.map((_, i) => grids.some((g) => Math.abs(g[i] - grids[0][i]) > 8)) ?? [];
}

/**
 * A coarse fingerprint (32x18 cells, 8 brightness levels). A new fingerprint is a new place on screen:
 * the player standing somewhere new, a scroll, a new room or menu. It plays the role of the Roblox
 * bots' "new 8-stud area". Masked cells are ignored.
 */
export function fingerprint(t: Thumb, mask: boolean[] = []): string {
	return cells(t)
		.map((v, i) => (mask[i] ? "x" : Math.min(7, Math.floor(v / 32)).toString()))
		.join("");
}

/** A screen that is one flat color (still loading, or broken). */
export function isBlank(t: Thumb): boolean {
	if (t.length === 0) return true;
	const mean = t.reduce((s, v) => s + v, 0) / t.length;
	const variance = t.reduce((s, v) => s + (v - mean) ** 2, 0) / t.length;
	return Math.sqrt(variance) < 3;
}

/** Decodes screenshots in a blank page of the same browser, so no image library is needed. */
export class Eye {
	private decoder: Page;

	private constructor(decoder: Page) {
		this.decoder = decoder;
	}

	static async open(browser: Browser): Promise<Eye> {
		const context = await browser.newContext();
		return new Eye(await context.newPage());
	}

	async look(page: Page): Promise<Thumb> {
		const shot = await page.screenshot({ type: "jpeg", quality: 60, scale: "css", timeout: 5000 });
		return this.decoder.evaluate(
			async ({ b64, w, h }) => {
				const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
				const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
				const canvas = new OffscreenCanvas(w, h);
				const ctx = canvas.getContext("2d");
				if (!ctx) throw new Error("no 2d context for decoding");
				ctx.drawImage(bitmap, 0, 0, w, h);
				const data = ctx.getImageData(0, 0, w, h).data;
				const gray: number[] = new Array(w * h);
				for (let i = 0; i < w * h; i++) {
					gray[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
				}
				return gray;
			},
			{ b64: shot.toString("base64"), w: THUMB_W, h: THUMB_H },
		);
	}

	async close(): Promise<void> {
		await this.decoder.context().close();
	}
}

/** Cells that differ between two fingerprints (masked cells never count). */
export function distance(a: string, b: string): number {
	let n = 0;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && a[i] !== "x" && b[i] !== "x") n++;
	return n;
}

/**
 * A screen is new when it differs from every screen seen so far by more than `minCells` cells.
 * The player sprite alone touches a handful of cells, so walking back over ground already covered
 * (say, after a respawn) is not new; a scroll, a new room or a menu is.
 */
export const NEW_SCREEN_CELLS = 8;

export function isNew(fp: string, seen: string[], minCells = NEW_SCREEN_CELLS): boolean {
	return seen.every((s) => distance(fp, s) > minCells);
}
