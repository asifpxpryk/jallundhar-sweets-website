import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { aisleSeo, OG_DEFAULTS, sectionSeo } from "./seo";
import { listAisles, listSections } from "./categoryCatalog";
import { SITE_ALTERNATE_NAMES, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "./site";

/**
 * The site is written for customers all over Pakistan, so the city is named only where they need it.
 * Adding a file here means it states the shop's address or its Live Kitchen. Delivery is all over Pakistan.
 */
const MAY_NAME_THE_CITY = new Set([
  "lib/site.ts", // the address itself, and where orders are sent from in the home page description
  "app/visit/page.tsx", // address and map
  "app/return-policy/page.tsx", // address for returns
  "app/live-kitchen/page.tsx", // hot food, only near the shop
  "components/Footer.tsx", // address
  "components/LocalBusinessJsonLd.tsx", // address for Google
  "components/HomeIntro.tsx", // address
  "lib/shopExteriorBanner.ts", // banner inviting people to the shop
]);

const CITY = /rahim\s*yar\s*khan|shahi road|SITE_CITY|SITE_STREET|SITE_FULL_ADDRESS/i;
// A photo's alt text and the shop's own Facebook address are not page copy.
const NOT_COPY = /alt="[^"]*"/g;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts") ? [file] : [];
  });
}

test("the city is named only where the address is given", () => {
  const files = [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib"), "public/manifest.json"];
  assert.ok(files.length > 100);
  const extra = files.filter(
    (file) => !MAY_NAME_THE_CITY.has(file) && CITY.test(readFileSync(path.join(root, file), "utf8").replace(NOT_COPY, ""))
  );
  assert.deepEqual(extra, []);
});

const state = { hiddenSections: [], hiddenAisles: [] };
const pages = listSections(state).flatMap((section) => [
  sectionSeo(section.slug, section.name),
  ...listAisles(state, section.slug).map((aisle) => aisleSeo(section.slug, section.name, aisle.name)),
]);

test("every category page is titled for the whole country, under one site name", () => {
  assert.ok(pages.length > 50);
  for (const page of [...pages, sectionSeo("new-section", "New Section")]) {
    assert.doesNotMatch(`${page.title} ${page.description}`, /rahim yar khan|shahi road/i);
    assert.ok(page.title.endsWith(` | ${SITE_NAME}`), page.title);
    assert.ok(page.description.length <= 155, page.description);
  }
});

test("delivery is never limited to one city", () => {
  const limited = /deliver[^.]{0,40}\b(?:in|within|to homes in) (?:rahim|\$?\{SITE_CITY)|Delivery: Rahim|"City"/i;
  for (const file of [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib")]) {
    assert.doesNotMatch(readFileSync(path.join(root, file), "utf8"), limited, file);
  }
  assert.match(SITE_DESCRIPTION, /all over Pakistan/);
  assert.match(sectionSeo("sweets", "Sweets").title, /All Over Pakistan/);
});

test("sweets is the one word used, never mithai beside it", () => {
  for (const file of [...sourceFiles("app"), ...sourceFiles("components"), "lib/site.ts", "lib/seo.ts", "lib/merchantFeed.ts", "public/manifest.json"]) {
    const copy = readFileSync(path.join(root, file), "utf8")
      .replace(/^\s*(?:\/\*\*?|\*|\/\/).*$/gm, "") // comments
      .replace(/savedAs: "[^"]*"/g, "");
    assert.doesNotMatch(copy, /mithai/i, file);
  }
});

test("the home page fits a search result and names the site one way", () => {
  assert.ok(SITE_TITLE.length <= 60);
  assert.ok(SITE_DESCRIPTION.length <= 155);
  assert.ok(SITE_TITLE.startsWith(SITE_NAME));
  assert.equal(OG_DEFAULTS.siteName, SITE_NAME);
  assert.ok(!SITE_ALTERNATE_NAMES.includes(SITE_NAME));
});
