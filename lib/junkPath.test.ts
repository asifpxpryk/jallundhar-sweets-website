import assert from "node:assert/strict";
import test from "node:test";
import { isJunkPath } from "./junkPath";

test("scanner probes are junk", () => {
  for (const path of [
    "/.env", "/api/v1/.env", "/.git/config", "/xmlrpc.php", "/wp-admin/phpinfo.php", "/.well-known/traffic-advice",
    "/.env~", "/backup.sql", "/wp-json/batch/v1", "/products/5881.png", "/gcp-key.json", "/alfanew.php7",
  ]) {
    assert.equal(isJunkPath(path), true, path);
  }
});

test("real pages are not", () => {
  for (const path of [
    "/", "/bakery", "/general/noodles", "/product/milky-bread-full", "/product/a.b", "/sitemap.xml", "/robots.txt",
    "/merchant-feed.xml", "/favicon.ico", "/icon.png", "/apple-icon.png", "/api/catalog", "/api/small-photo/x.webp",
    "/account", "/live-kitchen", "/img/rrrr/storage/v1/object/public/product-photos/a.webp",
  ]) {
    assert.equal(isJunkPath(path), false, path);
  }
});
