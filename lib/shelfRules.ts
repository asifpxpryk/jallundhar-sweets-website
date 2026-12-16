/**
 * Which home shelf an item belongs on. One rule for the home page rows and their "View All" pages:
 * an item with a deal (a website deal tick or a running shop POS deal) is a deal, and a deal never
 * shows under New Arrivals, even when it is also ticked "New arrival". Once the deal ends, the item
 * goes back to New Arrivals by itself.
 */
import { hasCatalogPhoto } from "@/lib/catalogPhoto";
import { activePosDeal } from "@/lib/posDeal";
import type { MenuCategory, MenuItem } from "@/lib/types";

type ShelfItem = Pick<MenuItem, "name" | "is_new_arrival" | "is_deal" | "pos_deal_price" | "pos_deal_ends_at">;

/** The name two listings of one product share (sizes and copies of an item are matched by it). */
export function shelfName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, " ").trim();
}

/** True when the item is on deal right now: ticked "Deal" on the website, or a shop deal that hasn't ended. */
export function hasDeal(item: ShelfItem, now: number = Date.now()): boolean {
  return Boolean(item.is_deal) || activePosDeal(item, now) !== null;
}

/** Names of every product on deal, so another listing of the same product stays off New Arrivals too. */
export function dealNames(items: Iterable<ShelfItem>, now: number = Date.now()): Set<string> {
  const names = new Set<string>();
  for (const item of items) {
    if (hasDeal(item, now)) names.add(shelfName(item.name));
  }
  return names;
}

/**
 * The New Arrivals test: ticked "New arrival", not on deal, and no other listing of the same
 * product on deal (`onDeal` from {@link dealNames} over the whole catalogue).
 */
export function isNewArrival(item: ShelfItem, onDeal: Set<string>, now: number = Date.now()): boolean {
  if (!item.is_new_arrival) return false;
  if (hasDeal(item, now)) return false;
  return !onDeal.has(shelfName(item.name));
}

/** The flagged items of `catalog`, once each by name, leaving out preview-only, hidden and photo-less ones. */
export function pickShelfItems(catalog: MenuCategory[], flag: (item: MenuItem) => boolean): MenuItem[] {
  const seen = new Set<string>();
  const out: MenuItem[] = [];
  for (const category of catalog) {
    for (const item of category.items) {
      if (!flag(item)) continue;
      if (item.preview_only || item.is_hidden || !hasCatalogPhoto(item)) continue;
      const key = shelfName(item.name);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}
