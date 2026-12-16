import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { pageSlice } from "@/lib/pageSlice";

const list = Array.from({ length: 124 }, (_, i) => i + 1);

describe("admin menu pages", () => {
  test("10 items a page, every item reachable", () => {
    const first = pageSlice(list, 0, 10);
    assert.deepEqual(first.items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(first.pages, 13);
    assert.deepEqual(pageSlice(list, 12, 10).items, [121, 122, 123, 124]);
  });

  test("a page past the end shows the last page", () => {
    assert.equal(pageSlice(list, 50, 10).page, 12);
    assert.equal(pageSlice(list, -3, 10).page, 0);
  });

  test("an empty list is one empty page", () => {
    assert.deepEqual(pageSlice([], 0, 10), { items: [], page: 0, pages: 1 });
  });
});
