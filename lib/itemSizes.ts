/**
 * Extra sizes the shop sells a product in, set in the admin panel: for example a chocolate bar
 * at Rs 30 that is also sold as a 1 kg pack for Rs 3150. Kept in the store settings row (see
 * storeVisibility.ts), so it works for POS-linked products too and needs no database change.
 *
 * The product's own price stays the first size ("1 bar") and keeps its cart id, so the shop POS
 * reads those orders as before. Each extra size has its own cart id: `<product id>~size-<label>`.
 */
import { isWeighedSweet } from "@/lib/sweetWeight";
import type { MenuItem } from "@/lib/types";

export type ItemSize = { label: string; price: number };
export type ItemSizes = { base: string; extra: ItemSize[] };
export type SizeChoice = { id: string; label: string; price: number; is_available: boolean; base: boolean };

export const SIZE_ID_MARK = "~size-";
export const MAX_EXTRA_SIZES = 6;
const MAX_LABEL = 30;
const MAX_PRICE = 1_000_000;
const DEFAULT_BASE = "Single";

export function sizeSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function sizeLineId(itemId: string, label: string): string {
  return `${itemId}${SIZE_ID_MARK}${sizeSlug(label)}`;
}

/** The product id and size slug in a size's cart id; null for any other id. */
export function parseSizeLineId(id: string): { itemId: string; slug: string } | null {
  const at = id.lastIndexOf(SIZE_ID_MARK);
  if (at <= 0) return null;
  const slug = id.slice(at + SIZE_ID_MARK.length);
  return slug ? { itemId: id.slice(0, at), slug } : null;
}

function cleanLabel(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, MAX_LABEL) : "";
}

/** A size list as it can be saved: labels set, whole prices, no repeats, at most MAX_EXTRA_SIZES. Null when empty. */
export function cleanSizes(base: unknown, extra: unknown): ItemSizes | null {
  const rows = Array.isArray(extra) ? extra : [];
  const seen = new Set<string>();
  const sizes: ItemSize[] = [];
  const baseLabel = cleanLabel(base) || DEFAULT_BASE;
  seen.add(sizeSlug(baseLabel));
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const label = cleanLabel((row as Record<string, unknown>).label);
    const price = Math.round(Number((row as Record<string, unknown>).price));
    const slug = sizeSlug(label);
    if (!label || !slug || seen.has(slug)) continue;
    if (!Number.isFinite(price) || price <= 0 || price > MAX_PRICE) continue;
    seen.add(slug);
    sizes.push({ label, price });
    if (sizes.length >= MAX_EXTRA_SIZES) break;
  }
  return sizes.length ? { base: baseLabel, extra: sizes } : null;
}

/** The settings row's `itemSizes`, keeping only entries that still clean to something. */
export function parseItemSizes(raw: unknown): Record<string, ItemSizes> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, ItemSizes> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!id || !value || typeof value !== "object") continue;
    const entry = value as Record<string, unknown>;
    const sizes = cleanSizes(entry.base, entry.extra);
    if (sizes) out[id] = sizes;
  }
  return out;
}

/**
 * Reads the admin box: one size per line, the name then its price, e.g. "1 kg pack = 3150".
 * Returns an error naming the first line it can't read, so nothing is half saved.
 */
export function parseSizesText(text: string): { sizes: ItemSize[]; error: string } {
  const sizes: ItemSize[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(/^(.*?)[\s:=\-–—]+(?:rs\.?\s*)?([\d,]+)\s*(?:rs\.?)?$/i);
    const label = match ? cleanLabel(match[1]) : "";
    const price = match ? Number(match[2].replace(/,/g, "")) : NaN;
    if (!label || !Number.isFinite(price) || price <= 0) {
      return { sizes: [], error: `Size line "${line}" needs a name and a price, e.g. "1 kg pack = 3150".` };
    }
    sizes.push({ label, price: Math.round(price) });
  }
  if (sizes.length > MAX_EXTRA_SIZES) return { sizes: [], error: `At most ${MAX_EXTRA_SIZES} extra sizes.` };
  return { sizes, error: "" };
}

/** The admin box's text for saved sizes. */
export function sizesText(sizes: ItemSizes | undefined): string {
  return (sizes?.extra ?? []).map((size) => `${size.label} = ${size.price}`).join("\n");
}

/** Settings with this product's sizes replaced (or removed when `sizes` is null). */
export function withItemSizes(
  all: Record<string, ItemSizes>,
  id: string,
  sizes: ItemSizes | null
): Record<string, ItemSizes> {
  const next = { ...all };
  if (sizes) next[id] = sizes;
  else delete next[id];
  return next;
}

/** The field a shelf item carries: only for plain products (not size groups like pizzas). */
export function sizeFields(id: string, all: Record<string, ItemSizes> | undefined): Pick<MenuItem, "sizes"> {
  const sizes = all?.[id];
  return sizes ? { sizes } : {};
}

type SizedItem = Pick<MenuItem, "id" | "name" | "category_id" | "price" | "is_available" | "sizes" | "variants">;

/**
 * The choices a customer picks from: the product's own price first, then each extra size.
 * Empty when the product has no extra sizes, or is a size group (pizza) or loose mithai by weight.
 */
export function sizeChoices(item: SizedItem): SizeChoice[] {
  const sizes = item.sizes;
  if (!sizes?.extra.length || item.variants?.length || isWeighedSweet(item)) return [];
  const available = item.is_available !== false;
  return [
    { id: item.id, label: sizes.base, price: Number(item.price), is_available: available, base: true },
    ...sizes.extra.map((size) => ({
      id: sizeLineId(item.id, size.label),
      label: size.label,
      price: size.price,
      is_available: available,
      base: false,
    })),
  ];
}

/** The extra size a size cart id names on this product, or null. */
export function extraSizeFor(item: SizedItem, lineId: string): SizeChoice | null {
  return sizeChoices(item).find((choice) => !choice.base && choice.id === lineId) ?? null;
}
