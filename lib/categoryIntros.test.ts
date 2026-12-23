import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryIntro, categoryIntroPaths } from "@/lib/categoryIntros";

const fullText = (path: string) => {
  const intro = categoryIntro(path);
  return intro ? `${intro.text} ${intro.link ? intro.link.before + intro.link.label + intro.link.after : ""}` : "";
};

test("sweets, bakery and cream cakes have an intro", () => {
  assert.deepEqual(categoryIntroPaths(), ["/sweets", "/bakery", "/bakery/cream-cakes"]);
});

test("other pages have none, Celebrations included", () => {
  for (const path of ["/celebrations", "/celebrations/candles", "/general", "/sweets/special", "/constructor"]) {
    assert.equal(categoryIntro(path), null);
  }
});

test("intros leave out the city, the street and other companies' bread", () => {
  for (const path of categoryIntroPaths()) assert.doesNotMatch(fullText(path), /rahim yar khan|shahi road|\bdawn\b/i);
});
