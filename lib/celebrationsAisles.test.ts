import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { currentPlacement, partyAisleFor, sortPartyPlacement } from "@/lib/celebrationsAisles";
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
      ["boxes", "Boxes", "/celebrations/boxes"],
      ["tokri", "Tokri", "/celebrations/tokri"],
      ["candles", "Candles", "/celebrations/candles"],
      ["balloons", "Balloons", "/celebrations/balloons"],
      ["decorations", "Banners & Decorations", "/celebrations/decorations"],
      ["party-wear", "Caps & Party Wear", "/celebrations/party-wear"],
      ["tableware", "Plates, Cups & Napkins", "/celebrations/tableware"],
      ["poppers-sprays", "Poppers & Snow Spray", "/celebrations/poppers-sprays"],
    ]);
    assert.equal(isValidPlacement("celebrations", "candles"), true);
    assert.ok(!listAisles(state, "general").some((aisle) => aisle.slug === "party-supplies"));
    assert.equal(isValidPlacement("celebrations", "party-items"), true);
    assert.equal(isValidPlacement("general", "party-supplies"), false);
  });

  test("the old General Party Supplies place now means Celebrations > Party Items", () => {
    assert.equal(currentPlacement("general:party-supplies"), "celebrations:party-items");
    assert.equal(currentPlacement("general:household"), "general:household");
    const pump = item();
    const tape = item({ id: "pos-prd-2737", name: "DOUBLE TAPE" });
    assert.equal(effectivePlacementKey(tape, vis({ itemAisleKeys: { [tape.id]: "general:party-supplies" } })), "celebrations:party-items");
    assert.equal(effectivePlacementKey(tape, vis({ itemAisleKeys: { [tape.id]: "celebrations:party-items" } })), "celebrations:party-items");
    // The pump's name puts it with the balloons.
    assert.equal(effectivePlacementKey(pump, vis({ itemAisleKeys: { [pump.id]: "general:party-supplies" } })), "celebrations:balloons");
  });

  test("a POS party item with no placement goes to the Celebrations aisle its name fits", () => {
    assert.equal(defaultPlacementKey(item({ name: "BIRTHDAY JHALER" })), "celebrations:decorations");
    assert.equal(defaultPlacementKey(item({ name: "SPARKLING CANDLE SMALL" })), "celebrations:candles");
    assert.equal(defaultPlacementKey(item({ category_id: "general:party-supplies", name: "Something" })), "celebrations:party-items");
  });

  test("a tokri the POS placed in Party Items shows under Tokri, not in Party Items or Household", () => {
    const tokri = item({ id: "pos-prd-2351", name: "GOL TOKRI 0 SIZE" });
    assert.equal(defaultPlacementKey(tokri), "general:household");
    const placed = vis({ itemAisleKeys: { [tokri.id]: "celebrations:party-items" } });
    assert.deepEqual(itemsForPlacement("celebrations:tokri", placed, [tokri]).map((row) => row.id), [tokri.id]);
    assert.deepEqual(itemsForPlacement("celebrations:party-items", placed, [tokri]).map((row) => row.id), []);
    assert.deepEqual(itemsForPlacement("general:household", placed, [tokri]).map((row) => row.id), []);
  });

  test("a product the admin puts straight in a smaller aisle stays there whatever its name", () => {
    const tape = item({ id: "pos-prd-2737", name: "DOUBLE TAPE" });
    const placed = vis({ itemAisleKeys: { [tape.id]: "celebrations:decorations" } });
    assert.equal(effectivePlacementKey(tape, placed), "celebrations:decorations");
    assert.deepEqual(itemsForPlacement("celebrations:decorations", placed, [tape]).map((row) => row.id), [tape.id]);
    const cup = item({ id: "pos-prd-2740", name: "PARTY CUP" });
    assert.equal(effectivePlacementKey(cup, vis({ itemAisleKeys: { [cup.id]: "celebrations:candles" } })), "celebrations:candles");
  });

  test("the gift boxes on Celebrations itself show under Boxes", () => {
    const vis0 = vis();
    const boxes = itemsForPlacement("celebrations:boxes", vis0, []).map((row) => row.id);
    assert.equal(boxes.length, 8);
    assert.ok(boxes.every((id) => id.startsWith("baby-celebrations")));
    assert.deepEqual(itemsForPlacement("celebrations", vis0, []).map((row) => row.id), []);
    const placed = vis({ itemAisleKeys: { "baby-celebrations-gift-box-1-small": "celebrations" } });
    assert.ok(itemsForPlacement("celebrations:boxes", placed, []).some((row) => row.id === "baby-celebrations-gift-box-1-small"));
    const page = itemsForSectionPage("celebrations", vis({ hiddenAisles: ["boxes"] }), [], []).map((row) => row.id);
    assert.ok(!page.some((id) => id.startsWith("baby-celebrations")), "a hidden Boxes aisle hides the gift boxes");
  });

  test("the placement only changes for Party Items and boxes on Celebrations itself", () => {
    assert.equal(sortPartyPlacement("general:household", "GOL TOKRI 0 SIZE"), "general:household");
    assert.equal(sortPartyPlacement("celebrations", "NUMBER CANDLE"), "celebrations");
    assert.equal(sortPartyPlacement("celebrations", "It's a Boy Gift Box (Small)"), "celebrations:boxes");
    assert.equal(sortPartyPlacement("general:chocolates", "DAIRY MILK GIFT BOX 600"), "general:chocolates");
    assert.equal(sortPartyPlacement("celebrations:party-items", ""), "celebrations:party-items");
  });

  test("every party item of the shop lands in the aisle its name fits", () => {
    const expected: Record<string, string | null> = {
      "DILL TOKRI 1 SIZE": "tokri",
      "GOL TOKRI 01 SIZE": "tokri",
      "ROUND TOKRI 2 SIZE BLK & GOLDEN": "tokri",
      "ROUND TOKRI A SIZE": "tokri",
      "Round Tokri 4 Size White & Golden": "tokri",
      "NUMBER CANDLE": "candles",
      "GOLDEN NUM CANDLE": "candles",
      "PENCIL CANDLE": "candles",
      "SLIM SHINE CANDLE": "candles",
      "SMALL CANDLE 10 PCS PACK": "candles",
      "SMALL CANDLE LED": "candles",
      "SPARKLING CANDLE LARGE": "candles",
      "SPARKLING CANDLES MEDIUM": "candles",
      "SPIRAL CANDLE": "candles",
      "THIPA CANDLE 10PCS PACK": "candles",
      "BALLOON AIR PUMP": "balloons",
      "DANA BALLOONS 5 PIECES PACK": "balloons",
      "FOIL BALLOON 1 PC": "balloons",
      "HBD FOIL BALLON 13 PCS SET": "balloons",
      "PARTY BALLOON": "balloons",
      "THEME BALLOONS PACKET": "balloons",
      "BIRTHDAY JHALER": "decorations",
      "BIRTHDAY LETTER BANNER": "decorations",
      "HBD BANNER": "decorations",
      "HAPPY BIRTHDAY FLAGS": "decorations",
      "CAKE TOPPER LARGE": "decorations",
      "SMALL CAKE TOPPER": "decorations",
      "BIRTHDAY PARTY GATA CAP": "party-wear",
      "FANCY BIRTHDAY CAP LARGE": "party-wear",
      "FANCY BIRTHDAY CAP SMALL": "party-wear",
      "DORAEMON FACE MASK": "party-wear",
      "HBD GLASSES & HAIR BAND": "party-wear",
      "SASH PATTI BIRTHDAY": "party-wear",
      "BIRTHDAY PLATE SPOON": "tableware",
      "BIRTHDAY PLATES LARGE SIZE": "tableware",
      "BIRTHDAY PLATES SMALL SIZE": "tableware",
      "PARTY CUP": "tableware",
      "PARTY SPOON PACK": "tableware",
      "TUX TABLE NAPKIN 50S": "tableware",
      "PARTY POP": "poppers-sprays",
      "PARTY SNOW SPRAY SMALL": "poppers-sprays",
      "SNOW SPRAY LARGE": "poppers-sprays",
      "SMOKE POPPER 3 PCS PACK": "poppers-sprays",
      "SMOKE POPPER 5 PCS PACK": "poppers-sprays",
      // Names as the website shows them.
      "Smoke Poper 5 PCS Pack": "poppers-sprays",
      "Smoke Poper 3 PCS Pack": "poppers-sprays",
      "Sparkling Candles 150": "candles",
      "Foil Ballon 1 PC": "balloons",
      "Theme Balloons Packit": "balloons",
      "Hbd Foil Ballon 13 PCS Set": "balloons",
      "GIFT BOX": "boxes",
      "Party Favor Boxes": "boxes",
      "DOUBLE TAPE": null,
      "MINI WATER BUBBLE FUN": null,
    };
    for (const [name, aisle] of Object.entries(expected)) assert.equal(partyAisleFor(name), aisle, name);
  });

  test("the Celebrations page lists the gift boxes and the party items together", () => {
    const pump = item();
    const page = itemsForSectionPage("celebrations", vis(), [], [pump]);
    const ids = page.map((row) => row.id);
    assert.ok(ids.includes(pump.id), "party item listed");
    assert.ok(ids.some((id) => id.startsWith("baby-celebrations")), "gift boxes still listed");
    assert.equal(new Set(ids).size, ids.length, "no product twice");
  });

  test("a hidden aisle keeps its products off the Celebrations page", () => {
    const pump = item();
    const tape = item({ id: "pos-prd-2737", name: "DOUBLE TAPE" });
    const hidden = vis({ hiddenAisles: ["party-items", "balloons"] });
    const ids = itemsForSectionPage("celebrations", hidden, [], [pump, tape]).map((row) => row.id);
    assert.ok(!ids.includes(pump.id));
    assert.ok(!ids.includes(tape.id));
    const shown = itemsForSectionPage("celebrations", vis({ hiddenAisles: ["party-items"] }), [], [pump, tape]).map((row) => row.id);
    assert.deepEqual([shown.includes(pump.id), shown.includes(tape.id)], [true, false]);
  });

  test("other sections still list only what is placed on the section itself", () => {
    const pump = item();
    assert.deepEqual(itemsForSectionPage("general", vis(), [], [pump]).map((row) => row.id), []);
  });

  test("Google sees party items as party supplies, gift boxes as food gift baskets", () => {
    assert.equal(googleProductCategory("celebrations", "party-items"), "Arts & Entertainment > Party & Celebration > Party Supplies");
    assert.equal(googleProductCategory("celebrations", "candles"), "Arts & Entertainment > Party & Celebration > Party Supplies");
    assert.equal(googleProductCategory("celebrations", "tokri"), "Arts & Entertainment > Party & Celebration > Party Supplies");
    assert.equal(googleProductCategory("celebrations"), "Food, Beverages & Tobacco > Food Items > Food Gift Baskets");
    assert.equal(googleProductCategory("celebrations", "boxes"), "Food, Beverages & Tobacco > Food Items > Food Gift Baskets");
  });
});
