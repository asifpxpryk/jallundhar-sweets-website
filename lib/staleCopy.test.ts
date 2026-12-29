import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { answersFromLastCopy, rebuildsWhenTooOld, STALE_COPY_LIMIT_S, staleSince, tooStaleToServe } from "./staleCopy";

const WEEK = 604800;
const written = Date.UTC(2026, 11, 12, 6, 0, 0);
const later = written + 86_400_000;

test("a copy nothing has touched is not stale", () => {
  assert.equal(staleSince(written, WEEK, null, WEEK, later), null);
});

test("a POS refresh after the copy was written makes it stale from that moment", () => {
  const refresh = written + 3_600_000;
  assert.equal(staleSince(written, WEEK, refresh, WEEK, later), refresh);
});

test("running out of revalidate time makes it stale too, whichever comes first", () => {
  const expires = written + 60_000;
  assert.equal(staleSince(written, 60, null, WEEK, later), expires);
  assert.equal(staleSince(written, 60, written + 3_600_000, WEEK, later), expires);
  assert.equal(staleSince(written, false, null, WEEK, later), null);
  assert.equal(staleSince(written, 60, null, WEEK, written + 30_000), null);
});

test("a stale copy is served for a few minutes, then rebuilt while the visitor waits", () => {
  const since = written + 3_600_000;
  assert.equal(tooStaleToServe(null, since + 86_400_000), false);
  assert.equal(tooStaleToServe(since, since + 60_000), false);
  assert.equal(tooStaleToServe(since, since + STALE_COPY_LIMIT_S * 1000), false);
  assert.equal(tooStaleToServe(since, since + STALE_COPY_LIMIT_S * 1000 + 1), true);
});

test("the sitemap is always answered from its last copy, never built while Google waits", () => {
  assert.equal(answersFromLastCopy("/sitemap.xml"), true);
  assert.equal(rebuildsWhenTooOld("/sitemap.xml"), false);
});

test("the search lists and the Shopping list (prices) get both rules, and nothing else gets either", () => {
  for (const path of ["/api/catalog", "/api/menu", "/merchant-feed.xml"]) {
    assert.equal(answersFromLastCopy(path), true);
    assert.equal(rebuildsWhenTooOld(path), true);
  }
  for (const path of ["/", "/sweets", "/api/order", "/api/product-links", "/x/sitemap.xml", "/sitemap.xml/x", "/merchant-feedxml", "/x/merchant-feed.xml", "/robots.txt"]) {
    assert.equal(answersFromLastCopy(path), false, path);
    assert.equal(rebuildsWhenTooOld(path), false, path);
  }
});

test("the sitemap and the Shopping list read the menu once", () => {
  for (const file of ["../app/sitemap.ts", "../app/merchant-feed.xml/route.ts"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.equal(source.match(/loadListingRows\(\)/g)?.length, 1, file);
    assert.doesNotMatch(source, /loadSearchCatalog|loadSlugIndex|loadEmptySectionSlugs|loadBrandLookup|loadMenu\(|loadAllMenuItems/, file);
  }
});
