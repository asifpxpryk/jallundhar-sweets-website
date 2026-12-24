import assert from "node:assert/strict";
import test from "node:test";
import { orderWhatsappUrl, type OrderMessage } from "./orderWhatsapp";

const order: OrderMessage = {
  ref: "04BD8B55",
  orderNumber: 50,
  customerName: " Ali ",
  phone: "03001234567",
  address: "Street 1 & 2",
  location: "",
  notes: "",
  lines: [{ name: "Milky Bread", price: 200, quantity: 2 }],
  subtotal: 400,
};

test("the link opens the shop's chat with the order in it", () => {
  const url = new URL(orderWhatsappUrl(order));
  assert.equal(url.origin + url.pathname, "https://wa.me/923001538440");
  const text = url.searchParams.get("text") ?? "";
  assert.match(text, /New Order 04BD8B55/);
  assert.match(text, /Name: Ali\n/);
  assert.match(text, /Address: Street 1 & 2\n/);
  assert.match(text, /• Milky Bread x2 — Rs\. 400/);
  assert.match(text, /Delivery: all over Pakistan\. Charge confirmed on this chat\./);
  assert.match(text, /Track: .*50/);
});

test("empty fields are left out", () => {
  const url = new URL(orderWhatsappUrl({ ...order, customerName: "", orderNumber: null }));
  assert.doesNotMatch(url.searchParams.get("text") ?? "", /Name:|Location:|Notes:|Track:/);
});
