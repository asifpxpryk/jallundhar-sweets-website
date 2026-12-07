import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { matchesSearch, searchRank, searchWords } from "@/lib/searchMatch";

const HERSHEY = "Hershey's Creamy Milk Chocolate with Whole Almonds";

describe("product search", () => {
  test("the POS name finds the website name", () => {
    assert.ok(matchesSearch(HERSHEY, searchWords("HERSHEYS CREAMY MILK CHOCOLATE WITH WHOLE ALMONDS")));
  });

  test("apostrophes don't matter either way", () => {
    assert.ok(matchesSearch(HERSHEY, searchWords("hersheys")));
    assert.ok(matchesSearch("HERSHEYS KISSES 100G", searchWords("hershey's")));
    assert.ok(matchesSearch(HERSHEY, searchWords("hershey")));
  });

  test("words in any order", () => {
    assert.ok(matchesSearch(HERSHEY, searchWords("almond hershey")));
  });

  test("every word must be there", () => {
    assert.ok(!matchesSearch(HERSHEY, searchWords("hershey kisses")));
  });

  test("empty query matches", () => {
    assert.ok(matchesSearch(HERSHEY, searchWords("  ")));
  });

  test("the typed phrase ranks first", () => {
    const words = searchWords("milk chocolate");
    assert.ok(searchRank("Milk Chocolate Bar", words) < searchRank(HERSHEY, words));
    assert.ok(searchRank(HERSHEY, words) < searchRank("Chocolate Milk", words));
  });
});
