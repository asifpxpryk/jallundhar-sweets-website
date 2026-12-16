import assert from "node:assert/strict";
import test from "node:test";
import { BROWSER_CHECKS_EVERY_TIME, browserCacheControl } from "./browserCache";

test("a page from the fast path is checked with the server every time", () => {
  assert.equal(browserCacheControl("s-maxage=604678, stale-while-revalidate=2592000"), BROWSER_CHECKS_EVERY_TIME);
});

test("a page Next sends with s-maxage only, or swr only, is checked too", () => {
  assert.equal(browserCacheControl("s-maxage=31536000"), BROWSER_CHECKS_EVERY_TIME);
  assert.equal(browserCacheControl("public, stale-while-revalidate=60"), BROWSER_CHECKS_EVERY_TIME);
  assert.equal(browserCacheControl("S-MAXAGE=60, Stale-While-Revalidate=2592000"), BROWSER_CHECKS_EVERY_TIME);
});

test("headers that already tell the browser what to do are left alone", () => {
  assert.equal(browserCacheControl("public, max-age=31536000, immutable"), null);
  assert.equal(browserCacheControl("public, max-age=300"), null);
  assert.equal(browserCacheControl("s-maxage=60, max-age=0"), null);
  assert.equal(browserCacheControl("private, no-cache, no-store, max-age=0, must-revalidate"), null);
  assert.equal(browserCacheControl("no-store"), null);
  assert.equal(browserCacheControl("private, s-maxage=60"), null);
});

test("no header, or one without shared-cache times, is left alone", () => {
  assert.equal(browserCacheControl(null), null);
  assert.equal(browserCacheControl(""), null);
  assert.equal(browserCacheControl("public"), null);
});
