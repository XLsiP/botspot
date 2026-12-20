import { test } from "node:test";
import assert from "node:assert/strict";
import { THUMB_H, THUMB_W, changedPixels, distance, fingerprint, idleMask, isBlank, isNew, type Thumb } from "../src/vision.ts";

const flat = (v: number): Thumb => new Array(THUMB_W * THUMB_H).fill(v);
function withBox(base: Thumb, x0: number, y0: number, w: number, h: number, v: number): Thumb {
	const t = [...base];
	for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) t[y * THUMB_W + x] = v;
	return t;
}

test("a flat screen is blank; a screen with something on it isn't", () => {
	assert.ok(isBlank(flat(30)));
	assert.ok(!isBlank(withBox(flat(30), 10, 10, 30, 20, 200)));
});

test("changed pixels ignores tiny brightness noise", () => {
	assert.equal(changedPixels(flat(100), flat(105)), 0);
	assert.equal(changedPixels(flat(100), withBox(flat(100), 0, 0, 4, 4, 200)), 16);
});

test("a small sprite moving is not a new screen; a big change is", () => {
	const sky = flat(190);
	const a = fingerprint(withBox(sky, 20, 40, 2, 3, 90));
	const b = fingerprint(withBox(sky, 26, 40, 2, 3, 90));
	assert.ok(!isNew(b, [a]));
	const scrolled = fingerprint(withBox(sky, 0, 50, 128, 22, 40));
	assert.ok(isNew(scrolled, [a, b]));
});

test("cells that move on their own are masked out", () => {
	const still = flat(100);
	const blink = withBox(still, 0, 0, 8, 8, 250);
	const mask = idleMask([still, blink, still]);
	assert.equal(mask.filter(Boolean).length, 4); // the 8x8 corner is 2x2 cells
	assert.equal(distance(fingerprint(still, mask), fingerprint(blink, mask)), 0);
});
