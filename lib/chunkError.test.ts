import assert from "node:assert/strict";
import test from "node:test";
import { RELOAD_GUARD_MS, isChunkLoadError, mayReload } from "./chunkError";

test("webpack's missing-file errors are recognised", () => {
  const error = new Error("Loading chunk 2421 failed.\n(error: https://www.jallundharmain.com/_next/static/chunks/2421-abc.js)");
  error.name = "ChunkLoadError";
  assert.equal(isChunkLoadError(error), true);
  assert.equal(isChunkLoadError(new Error("Loading chunk app/product/[id]/page failed.")), true);
  assert.equal(isChunkLoadError(new Error("Loading CSS chunk 8765 failed.")), true);
  assert.equal(isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: /x.js")), true);
});

test("other errors are not treated as missing files", () => {
  assert.equal(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'price')")), false);
  assert.equal(isChunkLoadError(null), false);
  assert.equal(isChunkLoadError("Loading chunk 1 failed"), false);
});

test("one automatic reload, then none for a minute", () => {
  const now = Date.UTC(2026, 11, 16, 10, 0, 0);
  assert.equal(mayReload(null, now), true);
  assert.equal(mayReload(now - 5_000, now), false);
  assert.equal(mayReload(now - RELOAD_GUARD_MS - 1, now), true);
  assert.equal(mayReload(Number.NaN, now), true);
});

test("a clock set back doesn't block reloads for good", () => {
  const now = Date.UTC(2026, 11, 16, 10, 0, 0);
  assert.equal(mayReload(now + 3_600_000, now), true);
});
