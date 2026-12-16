import assert from "node:assert/strict";
import test from "node:test";
import { productLine } from "./cartLine";
import {
  cleanSizes,
  extraSizeFor,
  parseItemSizes,
  parseSizeLineId,
  parseSizesText,
  sizeChoices,
  sizeLineId,
  sizesText,
} from "./itemSizes";
import { priceOrderLines, type CatalogPrice } from "./orderPricing";
import { orderWhatsappUrl } from "./orderWhatsapp";
import type { MenuItem } from "./types";

const bar: MenuItem = {
  id: "pos-prd-3760",
  category_id: "general",
  name: "Vigos Crony Coconut Bar Chocolate",
  description: null,
  price: 30,
  image_url: null,
  is_available: true,
  sort_order: 1,
  pos_linked: true,
  sizes: { base: "1 bar", extra: [{ label: "1 kg pack", price: 3150 }] },
};
const PACK_ID = "pos-prd-3760~size-1-kg-pack";

test("the admin box reads one size per line, name then price", () => {
  assert.deepEqual(parseSizesText("1 kg pack = 3150\n\n Box of 12: Rs 340 \n6 pack - 1,700"), {
    sizes: [
      { label: "1 kg pack", price: 3150 },
      { label: "Box of 12", price: 340 },
      { label: "6 pack", price: 1700 },
    ],
    error: "",
  });
  assert.match(parseSizesText("1 kg pack").error, /needs a name and a price/);
  assert.match(parseSizesText("= 3150").error, /needs a name and a price/);
  assert.deepEqual(parseSizesText(""), { sizes: [], error: "" });
  assert.equal(sizesText(bar.sizes), "1 kg pack = 3150");
  assert.deepEqual(parseSizesText(sizesText(bar.sizes)).sizes, bar.sizes?.extra);
});

test("saved sizes drop bad rows, repeats and the product's own size name", () => {
  assert.deepEqual(
    cleanSizes(" 1 bar ", [
      { label: "1 kg pack", price: 3150 },
      { label: "1 KG pack", price: 3000 },
      { label: "1 bar", price: 30 },
      { label: "", price: 10 },
      { label: "free", price: 0 },
    ]),
    { base: "1 bar", extra: [{ label: "1 kg pack", price: 3150 }] }
  );
  assert.equal(cleanSizes("1 bar", []), null);
  assert.equal(cleanSizes("", [{ label: "Pack", price: 100 }])?.base, "Single");
  assert.deepEqual(parseItemSizes({ a: { base: "1", extra: [] }, b: bar.sizes, c: "x" }), { b: bar.sizes });
  assert.deepEqual(parseItemSizes(null), {});
});

test("size cart ids name their product", () => {
  assert.equal(sizeLineId(bar.id, "1 kg Pack"), PACK_ID);
  assert.deepEqual(parseSizeLineId(PACK_ID), { itemId: "pos-prd-3760", slug: "1-kg-pack" });
  assert.equal(parseSizeLineId("pos-prd-3760"), null);
  assert.equal(parseSizeLineId("~size-x"), null);
});

test("the product's own price is the first choice and keeps its cart id", () => {
  const choices = sizeChoices(bar);
  assert.deepEqual(
    choices.map((choice) => [choice.id, choice.label, choice.price, choice.base]),
    [
      ["pos-prd-3760", "1 bar", 30, true],
      [PACK_ID, "1 kg pack", 3150, false],
    ]
  );
  assert.equal(extraSizeFor(bar, PACK_ID)?.price, 3150);
  assert.equal(extraSizeFor(bar, bar.id), null);
  assert.equal(extraSizeFor(bar, "pos-prd-3760~size-box"), null);
  assert.deepEqual(sizeChoices({ ...bar, sizes: undefined }), []);
  // Size groups (pizzas) and mithai by weight keep their own sizes.
  assert.deepEqual(sizeChoices({ ...bar, variants: [{ id: "a", label: "Small", price: 1 }] }), []);
  assert.deepEqual(sizeChoices({ ...bar, category_id: "sweets", name: "Badam Barfi", price: 2400 }), []);
  assert.equal(sizeChoices({ ...bar, is_available: false })[1].is_available, false);
});

test("cart lines carry the chosen size's name and price; deals stay on the product's own size", () => {
  const onDeal: MenuItem = { ...bar, pos_deal_price: 25, pos_deal_label: "Offer" };
  const single = productLine(onDeal);
  assert.equal(single.id, "pos-prd-3760");
  assert.equal(single.name, "Vigos Crony Coconut Bar Chocolate (1 bar)");
  assert.equal(single.price, 25);

  const pack = productLine(onDeal, sizeChoices(onDeal)[1]);
  assert.equal(pack.id, PACK_ID);
  assert.equal(pack.name, "Vigos Crony Coconut Bar Chocolate (1 kg pack)");
  assert.equal(pack.price, 3150);
  assert.equal(pack.pos_deal_price, undefined);
  assert.equal(pack.sizes, undefined);

  // Without sizes nothing changes.
  assert.equal(productLine({ ...bar, sizes: undefined }).name, "Vigos Crony Coconut Bar Chocolate");
});

test("an order for the pack is priced at the pack price and reads as the pack", () => {
  const catalog = new Map<string, CatalogPrice | null>([
    [PACK_ID, { name: "Vigos Crony Coconut Bar Chocolate (1 kg pack)", prices: [3150], available: true, weighable: false }],
    [bar.id, { name: "Vigos Crony Coconut Bar Chocolate (1 bar)", prices: [30], available: true, weighable: false }],
  ]);
  const { lines, changes } = priceOrderLines(
    [
      { id: PACK_ID, name: "x", quantity: 1, unit_price: 3150, weighed: false },
      { id: bar.id, name: "x", quantity: 4, unit_price: 30, weighed: false },
    ],
    catalog
  );
  assert.deepEqual(changes, []);
  assert.deepEqual(lines[0], {
    product_id: PACK_ID,
    item_name: "Vigos Crony Coconut Bar Chocolate (1 kg pack)",
    quantity: 1,
    unit_price: 3150,
    line_total: 3150,
    size: "1 kg",
    unit_qty: 1,
  });
  assert.equal(lines[1].line_total, 120);

  // A browser that sent the bar price for the pack gets the cart corrected, not a Rs 30 pack.
  const cheap = priceOrderLines([{ id: PACK_ID, name: "x", quantity: 1, unit_price: 30, weighed: false }], catalog);
  assert.deepEqual(cheap.changes, [{ id: PACK_ID, name: "Vigos Crony Coconut Bar Chocolate (1 kg pack)", price: 3150 }]);

  const text = new URL(
    orderWhatsappUrl({
      ref: "A1",
      orderNumber: null,
      customerName: "",
      phone: "0300",
      address: "RYK",
      location: "",
      notes: "",
      lines: [{ name: "Vigos Crony Coconut Bar Chocolate (1 kg pack)", price: 3150, quantity: 1 }],
      subtotal: 3150,
    })
  ).searchParams.get("text");
  assert.match(text ?? "", /• Vigos Crony Coconut Bar Chocolate \(1 kg pack\) x1 — Rs\. 3,150/);
});
