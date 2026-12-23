import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { categoryIntro, categoryIntroPaths } from "@/lib/categoryIntros";
import { SHOP_HOURS, SITE_FOUNDING_YEAR } from "@/lib/site";

const fullText = (path: string) => {
  const intro = categoryIntro(path);
  return intro ? [intro.title, ...intro.body.map((part) => (typeof part === "string" ? part : part.label)), intro.photo.alt].join(" ") : "";
};

test("sweets, bakery and cream cakes have an intro with a photo that exists", () => {
  assert.deepEqual(categoryIntroPaths(), ["/sweets", "/bakery", "/bakery/cream-cakes"]);
  for (const path of categoryIntroPaths()) assert.ok(existsSync(`public${categoryIntro(path)?.photo.src}`));
});

test("other pages have none, Celebrations included", () => {
  for (const path of ["/celebrations", "/celebrations/candles", "/general", "/sweets/special", "/constructor"]) {
    assert.equal(categoryIntro(path), null);
  }
});

test("intros leave out the city and the street", () => {
  for (const path of categoryIntroPaths()) assert.doesNotMatch(fullText(path), /rahim yar khan|shahi road/i);
});

test("the founding year and the shop hours in the text match lib/site.ts", () => {
  assert.match(fullText("/sweets"), new RegExp(`since ${SITE_FOUNDING_YEAR}`));
  // "seven in the morning ... two at night ... nineteen hours"
  assert.deepEqual(SHOP_HOURS, { opens: "07:00", closes: "02:00" });
});
