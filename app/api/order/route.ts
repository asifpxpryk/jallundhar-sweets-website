import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { finishInBackground } from "@/lib/background";
import { loadOrderCatalog } from "@/lib/orderCatalog";
import { sendOrderEmail } from "@/lib/orderEmail";
import { parseOrderNumber, savedOrderNumber } from "@/lib/orderTracking";
import { parseOrderLines, priceOrderLines, unpricedOrderLines, type OrderLineInput } from "@/lib/orderPricing";
import { clientIp, rateHit, waitMessage } from "@/lib/rateLimit";
import { MIN_ORDER_TOTAL } from "@/lib/site";
import { createSupabaseAdmin, hasSupabaseSecret } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

const MINUTE = 60_000;
/** Per address: 5 orders in 10 minutes, then a 30 minute pause. */
const PER_IP = { limit: 5, windowMs: 10 * MINUTE, lockMs: 30 * MINUTE };
/** Per phone number: 6 orders an hour. */
const PER_PHONE = { limit: 6, windowMs: 60 * MINUTE, lockMs: 60 * MINUTE };
/** Whole site: 120 orders in 10 minutes means a flood, pause order saving for 10 minutes. */
const GLOBAL = { limit: 120, windowMs: 10 * MINUTE, lockMs: 10 * MINUTE };

const ALLOWED_ORIGINS = new Set(["https://www.jallundharmain.com", "https://jallundharmain.com"]);
const BOT_UA = /bot|crawl|spider|slurp|headless|python|curl|wget|scrapy|httpclient|go-http|axios|node-fetch/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function reject(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * Prices the cart from the shop's catalogue. If the catalogue itself can't be read, the order is
 * still taken at the browser's prices and marked unchecked, so a shop-side outage never loses it.
 */
async function priceFromCatalog(lines: OrderLineInput[]) {
  try {
    const catalog = await loadOrderCatalog(lines.map((line) => line.id));
    return { ...priceOrderLines(lines, catalog), checked: true };
  } catch (error) {
    console.error("Order pricing: catalogue unavailable", error);
    return { lines: unpricedOrderLines(lines), changes: [], checked: false };
  }
}

function orderClient() {
  if (hasSupabaseSecret()) return createSupabaseAdmin();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The order is finished even if the customer leaves before the reply. */
export async function POST(request: Request) {
  const order = takeOrder(request);
  finishInBackground(order);
  return order;
}

async function takeOrder(request: Request) {
  const origin = request.headers.get("origin") || "";
  const local = origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:");
  if (!ALLOWED_ORIGINS.has(origin) && !local) return reject(403, "Not allowed.");
  if (BOT_UA.test(request.headers.get("user-agent") || "")) return reject(403, "Not allowed.");

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return reject(400, "Bad request.");
  }

  const id = text(body.id, 40);
  const phone = text(body.phone, 30);
  const phoneDigits = phone.replace(/\D/g, "");
  const address = text(body.address, 400);
  const paymentMethod = body.payment_method === "advance" ? "advance" : "cod";
  if (!UUID.test(id)) return reject(400, "Bad request.");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) return reject(400, "Please enter a valid phone number.");
  if (!address) return reject(400, "Address is required.");

  const cartLines = parseOrderLines(body.items);
  if (!cartLines) return reject(400, "Bad request.");

  const ip = clientIp(request.headers);
  // Pricing runs alongside the rate checks; its answer is only used once they pass.
  const pricing = priceFromCatalog(cartLines);
  const limits = await Promise.all([
    rateHit(`order:ip:${ip}`, PER_IP, finishInBackground),
    rateHit(`order:phone:${phoneDigits}`, PER_PHONE, finishInBackground),
    rateHit("order:all", GLOBAL, finishInBackground),
  ]);
  const blocked = limits.find((result) => !result.allowed);
  if (blocked) {
    return NextResponse.json(
      {
        ok: false,
        limited: true,
        error: `Too many orders in a short time. Please try again in ${waitMessage(blocked.retryAfterSec)}, or call us.`,
      },
      { status: 429, headers: { "Retry-After": String(blocked.retryAfterSec) } }
    );
  }

  const priced = await pricing;
  if (priced.changes.length) {
    return NextResponse.json(
      { ok: false, changes: priced.changes, error: "Some items in your cart changed." },
      { status: 409 }
    );
  }
  const items = priced.lines;
  const total = items.reduce((sum, item) => sum + item.line_total, 0);
  if (total < MIN_ORDER_TOTAL) {
    return reject(422, `Minimum order is Rs. ${MIN_ORDER_TOTAL.toLocaleString()}. Please add more items.`);
  }

  const supabase = orderClient();
  if (!supabase) return reject(503, "Order saving is not configured.");

  const notes = text(body.notes, 1000);
  const customerName = text(body.customer_name, 120);
  const location = text(body.location, 300);
  const row = {
    id,
    customer_name: customerName || null,
    phone,
    address,
    location: location || null,
    payment_method: paymentMethod,
    notes: notes || null,
    subtotal: total,
    total,
    prices_checked: priced.checked,
  };
  let orderNumber: number | null = null;
  let error: { message: string } | null;
  if (hasSupabaseSecret()) {
    // The number comes back with the save; the public key may not read orders.
    const saved = await supabase.from("orders").insert(row).select("order_number").maybeSingle();
    error = saved.error;
    orderNumber = parseOrderNumber(saved.data?.order_number);
  } else {
    error = (await supabase.from("orders").insert(row)).error;
  }
  // The customer doesn't wait for the email; the shop gets it even when the save failed.
  finishInBackground(
    sendOrderEmail({
      ref: id.slice(0, 8).toUpperCase(),
      customerName,
      phone,
      address,
      location,
      paymentMethod,
      notes,
      items,
      total,
      saved: !error,
      pricesChecked: priced.checked,
    })
  );
  if (error) {
    console.error("Order not saved", id, error.message);
    return reject(502, "Could not save the order.");
  }

  const { error: linesError } = await supabase
    .from("order_items")
    .insert(items.map((item) => ({ order_id: id, ...item })));
  if (linesError) console.error("Order lines not saved", id, linesError.message);

  return NextResponse.json({ ok: true, order_number: orderNumber ?? (await savedOrderNumber(supabase, id)) });
}
