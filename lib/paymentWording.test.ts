import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { orderEmailHtml, type OrderEmail } from "./orderEmail";

const order: OrderEmail = {
  ref: "04BD8B55",
  customerName: "Ali",
  phone: "03001234567",
  address: "Street 1, Lahore",
  location: "",
  paymentMethod: "cod",
  notes: "",
  items: [{ item_name: "Milky Bread", quantity: 2, unit_price: 300, line_total: 600 }],
  total: 600,
  saved: true,
  pricesChecked: true,
};

// The owner, 24 Dec 2026: not every order is cash on delivery, only packed items are.
test("the shop's order email does not call the whole order cash on delivery", () => {
  assert.match(orderEmailHtml(order), /Cash on delivery for packed items only/);
  assert.doesNotMatch(orderEmailHtml({ ...order, paymentMethod: "advance" }), /Cash on delivery/);
});

test("the payment answer on the home page offers cash on delivery for packed items only", () => {
  const page = readFileSync(new URL("../components/HomeIntro.tsx", import.meta.url), "utf8");
  assert.match(page, /Packed items are paid cash on delivery\. For all other items, ask us on WhatsApp/);
  assert.doesNotMatch(page, /orders are paid cash on delivery/i);
});
