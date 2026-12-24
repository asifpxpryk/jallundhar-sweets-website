import type { CartLine } from "@/lib/types";
import { SITE_DELIVERY_AREA } from "@/lib/site";
import { orderTrackingUrl } from "@/lib/orderTracking";
import { weightLabel } from "@/lib/sweetWeight";

const WHATSAPP_NUMBER = "923001538440";

export type OrderMessage = {
  ref: string;
  orderNumber: number | null;
  customerName: string;
  phone: string;
  address: string;
  location: string;
  notes: string;
  lines: Pick<CartLine, "name" | "price" | "quantity" | "weighed">[];
  subtotal: number;
};

/** WhatsApp link that opens the shop's chat with the whole order written in it. */
export function orderWhatsappUrl(order: OrderMessage): string {
  const itemsList = order.lines
    .map((l) => {
      const amount = l.weighed ? weightLabel(l.quantity) : `x${l.quantity}`;
      return `• ${l.name} ${amount} — Rs. ${(l.price * l.quantity).toLocaleString()}`;
    })
    .join("\n");

  const message = [
    `🛍️ *New Order ${order.ref}*`,
    order.customerName.trim() ? `👤 Name: ${order.customerName.trim()}` : null,
    `📞 Number: ${order.phone.trim()}`,
    `📍 Address: ${order.address.trim()}`,
    order.location.trim() ? `📌 Location: ${order.location.trim()}` : null,
    "",
    "*Items:*",
    itemsList,
    "",
    `*Subtotal: Rs. ${order.subtotal.toLocaleString()}*`,
    `Delivery: ${SITE_DELIVERY_AREA}. Charge confirmed on this chat.`,
    order.notes.trim() ? `\n📝 Notes: ${order.notes.trim()}` : null,
    order.orderNumber ? `\nTrack: ${orderTrackingUrl(order.orderNumber)}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
