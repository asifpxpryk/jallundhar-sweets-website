import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { versionFrom } from "../build-tools/build-version.mjs";

describe("site version", () => {
  test("last number is the commit count on master", () => {
    assert.equal(versionFrom("1.0.1", 185), "1.0.185");
    assert.equal(versionFrom("1.0.1", 186), "1.0.186");
  });

  test("without a commit count it falls back to package.json", () => {
    assert.equal(versionFrom("1.0.1", 0), "1.0.1");
    assert.equal(versionFrom("1.0.1", Number.NaN), "1.0.1");
  });
});
