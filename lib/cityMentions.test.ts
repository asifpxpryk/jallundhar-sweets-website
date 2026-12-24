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
 * Adding a file here means it states the shop's address, its Live Kitchen, or where it delivers.
 */
const MAY_NAME_THE_CITY = new Set([
  "lib/site.ts", // the address itself, and "visit us on" in the home page description
  "app/visit/page.tsx", // address and map
  "app/return-policy/page.tsx", // address for returns
  "app/live-kitchen/page.tsx", // hot food, only near the shop
  "components/Footer.tsx", // address
  "components/LocalBusinessJsonLd.tsx", // address for Google
  "components/HomeIntro.tsx", // address and the delivery area
  "components/CartDrawer.tsx", // delivery address box
  "lib/orderWhatsapp.ts", // delivery line in the order message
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

test("the city is named only where the address or the delivery area is given", () => {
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

test("no title or description promises delivery all over Pakistan", () => {
  for (const text of [SITE_TITLE, SITE_DESCRIPTION, ...pages.flatMap((page) => [page.title, page.description])]) {
    assert.doesNotMatch(text, /deliver|nationwide|all over pakistan/i);
  }
});

test("the home page fits a search result and names the site one way", () => {
  assert.ok(SITE_TITLE.length <= 60);
  assert.ok(SITE_DESCRIPTION.length <= 155);
  assert.ok(SITE_TITLE.startsWith(SITE_NAME));
  assert.equal(OG_DEFAULTS.siteName, SITE_NAME);
  assert.ok(!SITE_ALTERNATE_NAMES.includes(SITE_NAME));
});
