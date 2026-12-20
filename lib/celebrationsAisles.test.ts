import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { currentPlacement } from "@/lib/celebrationsAisles";
import { listAisles } from "@/lib/categoryCatalog";
import {
  defaultPlacementKey,
  effectivePlacementKey,
  isValidPlacement,
  itemsForPlacement,
  itemsForSectionPage,
} from "@/lib/itemPlacement";
import { googleProductCategory } from "@/lib/seo";
import type { StoreVisibility } from "@/lib/storeVisibility";
import type { MenuItem } from "@/lib/types";

function item(fields: Partial<MenuItem> = {}): MenuItem {
  return {
    id: "pos-prd-2733",
    category_id: "general",
    name: "Balloon Air Pump",
    description: null,
    price: 180,
    image_url: "https://example.test/pump.webp",
    is_available: true,
    sort_order: 0,
    ...fields,
  };
}

function vis(fields: Partial<StoreVisibility> = {}): StoreVisibility {
  return {
    hiddenSections: [],
    hiddenAisles: [],
    hiddenItemIds: [],
    bestsellerIds: [],
    newArrivalIds: [],
    dealIds: [],
    dealLabels: {},
    itemSizes: {},
    itemAisleKeys: {},
    categoryNames: {},
    categoryImages: {},
    customCategories: [],
    bannerPages: {},
    shopExteriorText: {} as StoreVisibility["shopExteriorText"],
    ...fields,
  };
}

describe("Celebrations > Party Items", () => {
  test("is an aisle of Celebrations, not of General", () => {
    const state = { hiddenSections: [], hiddenAisles: [] };
    assert.deepEqual(listAisles(state, "celebrations").map((aisle) => [aisle.slug, aisle.name, aisle.href]), [
      ["party-items", "Party Items", "/celebrations/party-items"],
    ]);
    assert.ok(!listAisles(state, "general").some((aisle) => aisle.slug === "party-supplies"));
    assert.equal(isValidPlacement("celebrations", "party-items"), true);
    assert.equal(isValidPlacement("general", "party-supplies"), false);
  });

  test("the old General Party Supplies place now means Celebrations > Party Items", () => {
    assert.equal(currentPlacement("general:party-supplies"), "celebrations:party-items");
    assert.equal(currentPlacement("general:household"), "general:household");
    const pump = item();
    assert.equal(effectivePlacementKey(pump, vis({ itemAisleKeys: { [pump.id]: "general:party-supplies" } })), "celebrations:party-items");
    assert.equal(effectivePlacementKey(pump, vis({ itemAisleKeys: { [pump.id]: "celebrations:party-items" } })), "celebrations:party-items");
  });

  test("a POS party item with no placement goes to Party Items by its name", () => {
    assert.equal(defaultPlacementKey(item({ name: "BIRTHDAY JHALER" })), "celebrations:party-items");
    assert.equal(defaultPlacementKey(item({ name: "SPARKLING CANDLE SMALL" })), "celebrations:party-items");
    assert.equal(defaultPlacementKey(item({ category_id: "general:party-supplies", name: "Something" })), "celebrations:party-items");
  });

  test("an item the POS placed in Party Items (a tokri) shows there, not in Household", () => {
    const tokri = item({ id: "pos-prd-2351", name: "GOL TOKRI 0 SIZE" });
    assert.equal(defaultPlacementKey(tokri), "general:household");
    const placed = vis({ itemAisleKeys: { [tokri.id]: "celebrations:party-items" } });
    assert.deepEqual(itemsForPlacement("celebrations:party-items", placed, [tokri]).map((row) => row.id), [tokri.id]);
    assert.deepEqual(itemsForPlacement("general:household", placed, [tokri]).map((row) => row.id), []);
  });

  test("the Celebrations page lists the gift boxes and the party items together", () => {
    const pump = item();
    const page = itemsForSectionPage("celebrations", vis(), [], [pump]);
    const ids = page.map((row) => row.id);
    assert.ok(ids.includes(pump.id), "party item listed");
    assert.ok(ids.some((id) => id.startsWith("baby-celebrations")), "gift boxes still listed");
    assert.equal(new Set(ids).size, ids.length, "no product twice");
  });

  test("a hidden Party Items aisle keeps its products off the Celebrations page", () => {
    const pump = item();
    const ids = itemsForSectionPage("celebrations", vis({ hiddenAisles: ["party-items"] }), [], [pump]).map((row) => row.id);
    assert.ok(!ids.includes(pump.id));
  });

  test("other sections still list only what is placed on the section itself", () => {
    const pump = item();
    assert.deepEqual(itemsForSectionPage("general", vis(), [], [pump]).map((row) => row.id), []);
  });

  test("Google sees party items as party supplies, gift boxes as food gift baskets", () => {
    assert.equal(googleProductCategory("celebrations", "party-items"), "Arts & Entertainment > Party & Celebration > Party Supplies");
    assert.equal(googleProductCategory("celebrations"), "Food, Beverages & Tobacco > Food Items > Food Gift Baskets");
  });
});
