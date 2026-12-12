import { test } from "node:test";
import assert from "node:assert/strict";
import { customerProductName, fixProductSpelling, titleCaseStoreName } from "@/lib/productName";
import { productSlug } from "@/lib/productSlug";

test("fixes the shop's common misspellings and keeps the casing", () => {
  assert.equal(fixProductSpelling("MARBEL CAKE"), "MARBLE CAKE");
  assert.equal(fixProductSpelling("Marbel Cake"), "Marble Cake");
  assert.equal(fixProductSpelling("SPECIAL LAHORI LADU | Moti Choor Laddu"), "SPECIAL LAHORI LADDU | Moti Choor Laddu");
  assert.equal(fixProductSpelling("café favorites"), "café favourites");
  assert.equal(fixProductSpelling("Favorite"), "Favourite");
  // Whole words only.
  assert.equal(fixProductSpelling("Laddu Ladoo Marbled"), "Laddu Ladoo Marbled");
});

test("house names are Title Case with the spelling fixed", () => {
  assert.equal(customerProductName("MARBEL CAKE", "bakery"), "Marble Cake");
  assert.equal(customerProductName("SPECIAL LAHORI LADU | Moti Choor Laddu", "sweets"), "Special Lahori Laddu | Moti Choor Laddu");
});

test("general-store names in capitals become Title Case", () => {
  assert.equal(titleCaseStoreName("FERRY ROSE COLLECTION Chocolate t-12 140gm"), "Ferry Rose Collection Chocolate t-12 140gm");
  assert.equal(titleCaseStoreName("PEPSI 1.5L"), "Pepsi 1.5L");
  assert.equal(titleCaseStoreName("LU PRINCE BISCUIT"), "LU Prince Biscuit");
  assert.equal(titleCaseStoreName("7UP 500ML"), "7UP 500ML");
  assert.equal(titleCaseStoreName("NESTLE MILK PACK OF 6"), "Nestle Milk Pack of 6");
  assert.equal(titleCaseStoreName("KitKat 4 Finger"), "KitKat 4 Finger");
  assert.equal(customerProductName("FERRY ROSE COLLECTION", "chocolates"), "Ferry Rose Collection");
});

test("product URLs do not move when a spelling is fixed on screen", () => {
  assert.equal(productSlug({ id: "4620", name: "SPECIAL LAHORI LADU | Moti Choor Laddu", category_id: "sweets" }), "special-lahori-ladu-moti-choor-laddu");
  assert.equal(productSlug({ id: "pos-prd-9", name: "MARBEL CAKE", category_id: "bakery" }), "marbel-cake");
  assert.equal(productSlug({ id: "pos-prd-10", name: "FERRY ROSE COLLECTION", category_id: "chocolates" }), "ferry-rose-collection");
});
