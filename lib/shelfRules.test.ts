import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { dealNames, hasDeal, isNewArrival, pickShelfItems } from "@/lib/shelfRules";
import type { MenuCategory, MenuItem } from "@/lib/types";

const NOW = Date.parse("2026-12-16T12:00:00Z");
const HOUR = 3_600_000;

function item(fields: Partial<MenuItem> = {}): MenuItem {
  return {
    id: "pos-prd-1",
    category_id: "general",
    name: "Kitkat Chunky Chocolate Bar",
    description: null,
    price: 2200,
    image_url: "https://example.test/kitkat.webp",
    is_available: true,
    sort_order: 0,
    ...fields,
  };
}

function catalog(items: MenuItem[]): MenuCategory[] {
  return [{ id: "general", slug: "general", name: "General Store", items } as unknown as MenuCategory];
}

function newArrivals(items: MenuItem[]): MenuItem[] {
  const onDeal = dealNames(items, NOW);
  return pickShelfItems(catalog(items), (row) => isNewArrival(row, onDeal, NOW));
}

function dealShelf(items: MenuItem[]): MenuItem[] {
  return pickShelfItems(catalog(items), (row) => hasDeal(row, NOW));
}

describe("hasDeal", () => {
  test("a website Deal tick is a deal", () => {
    assert.equal(hasDeal(item({ is_deal: true, deal_label: "Rs. 1,850" }), NOW), true);
  });

  test("a running shop POS deal is a deal without the website tick", () => {
    assert.equal(hasDeal(item({ pos_deal_price: 1850, pos_deal_ends_at: new Date(NOW + HOUR).toISOString() }), NOW), true);
    assert.equal(hasDeal(item({ pos_deal_price: 1850, pos_deal_ends_at: null }), NOW), true);
  });

  test("an ended shop deal or no deal at all is not a deal", () => {
    assert.equal(hasDeal(item({ pos_deal_price: 1850, pos_deal_ends_at: new Date(NOW - HOUR).toISOString() }), NOW), false);
    assert.equal(hasDeal(item(), NOW), false);
  });
});

describe("New Arrivals leaves out items on deal", () => {
  test("a new arrival with a shop deal shows under deals, not New Arrivals", () => {
    const kitkat = item({ is_new_arrival: true, pos_deal_price: 1850, pos_deal_ends_at: null });
    assert.deepEqual(newArrivals([kitkat]), []);
    assert.deepEqual(dealShelf([kitkat]), [kitkat]);
  });

  test("a new arrival ticked Deal on the website shows under deals, not New Arrivals", () => {
    const hershey = item({
      id: "pos-prd-2",
      name: "Hershey's Creamy Milk Chocolate with Almonds",
      is_new_arrival: true,
      is_deal: true,
      deal_label: "Rs. 1,150",
    });
    assert.deepEqual(newArrivals([hershey]), []);
    assert.deepEqual(dealShelf([hershey]), [hershey]);
  });

  test("a new arrival with no deal stays in New Arrivals", () => {
    const ferrero = item({ id: "pos-prd-3", name: "Ferry Rose Collection", is_new_arrival: true });
    assert.deepEqual(newArrivals([ferrero]), [ferrero]);
    assert.deepEqual(dealShelf([ferrero]), []);
  });

  test("once the shop deal ends the item is back in New Arrivals", () => {
    const ended = item({ is_new_arrival: true, pos_deal_price: 1850, pos_deal_ends_at: new Date(NOW - HOUR).toISOString() });
    assert.deepEqual(newArrivals([ended]), [ended]);
    assert.deepEqual(dealShelf([ended]), []);
  });

  test("another listing of the same product stays out when one listing is on deal", () => {
    const onDeal = item({ id: "pos-prd-4", is_deal: true, deal_label: "Rs. 1,850" });
    const copy = item({ id: "kitkat-copy", name: "  KITKAT chunky   chocolate bar ", is_new_arrival: true });
    assert.deepEqual(newArrivals([onDeal, copy]), []);
  });
});
