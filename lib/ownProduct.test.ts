import { test } from "node:test";
import assert from "node:assert/strict";
import { isOwnProduct } from "@/lib/ownProduct";
import descriptions from "@/data/product-descriptions.json";
import { schemaBrand } from "@/lib/seo";

const item = (name: string, id = "x", company?: string) => ({ id, name, company });

test("only our sweets, bakery and snack counter are ours", () => {
  assert.equal(isOwnProduct(item("Badam Barfi (1 kg)"), "sweets"), true);
  assert.equal(isOwnProduct(item("Milky Bread Full"), "bakery"), true);
  assert.equal(isOwnProduct(item("Kitkat Cake (2 pound)"), "bakery"), true);
  assert.equal(isOwnProduct(item("Pizza Slice"), "snacks"), true);
});

test("other companies' products are never ours", () => {
  assert.equal(isOwnProduct(item("Vigos Crony Coconut Bar Chocolate"), "general"), false);
  assert.equal(isOwnProduct(item("Pepsi 1.5 Ltr"), "beverage"), false);
  assert.equal(isOwnProduct(item("Dawn Shawarma Bread"), "bakery"), false);
  assert.equal(isOwnProduct(item("Walnuts (250 g)"), "dry-fruits"), false);
  assert.equal(isOwnProduct(item("Pheeka Doodh", "x", "Nestle"), "sweets"), false);
  // Dairy is only partly ours: neutral unless the id is listed in data/own-products.json.
  assert.equal(isOwnProduct(item("Strawberry Flavoured Milk"), "dairy"), false);
});

test("structured data brand is ours only for our own products", () => {
  assert.equal(schemaBrand(item("Badam Barfi"), "sweets"), "Jallundhar Sweets");
  assert.equal(schemaBrand(item("Dawn Shawarma Bread"), "bakery"), null);
  assert.equal(schemaBrand(item("Vigos Crony Coconut Bar Chocolate"), "general"), null);
});

test("generated descriptions don't call other brands ours", () => {
  const text = (descriptions as Record<string, string>)["pos-prd-3760"];
  assert.ok(text.startsWith("Vigos Crony Coconut Bar Chocolate"));
  assert.doesNotMatch(text, /\bour\b|from Jallundhar/i);
});
