import { hasCatalogPhoto, keepsComingSoonCards } from "@/lib/catalogPhoto";
import type { MenuItem } from "@/lib/types";
import { assignSection, isSectionSlug } from "@/lib/sections";
import { isGeneralAisle } from "@/lib/generalAisles";
import { bakeryAisleForItem } from "@/lib/bakeryAisles";
import { sweetsAisleForItem } from "@/lib/sweetsAisles";
import { beverageAisleFor } from "@/lib/beverageAisles";
import { buildBrandIndex, guessGeneralAisle } from "@/lib/generalAisleGuess";
import { currentPlacement, sortPartyPlacement } from "@/lib/celebrationsAisles";
import { listAisles } from "@/lib/categoryCatalog";
import aisleItems from "@/data/aisle-items.json";
import type { StoreVisibility } from "@/lib/storeVisibility";
import { placementKey, parsePlacement, isValidPlacement, aislesForSection, SECTION_OPTIONS } from "@/lib/placementOptions";

export { placementKey, parsePlacement, isValidPlacement, aislesForSection, SECTION_OPTIONS };

type AisleCatalog = Record<string, MenuItem[]>;

const catalog = aisleItems as AisleCatalog;

function catalogKeyToPlacement(key: string): string {
  if (key.includes(":")) return currentPlacement(key);
  if (isGeneralAisle(key)) return `general:${key}`;
  // A former General aisle ("party-supplies") is called by its new place.
  const moved = currentPlacement(`general:${key}`);
  return moved === `general:${key}` ? key : moved;
}

/** Where the admin (or the POS) put the item, as that place is called now; "" when nowhere. */
function movedKey(vis: StoreVisibility, id: string): string {
  const key = vis.itemAisleKeys?.[id];
  return key ? currentPlacement(key) : "";
}

const defaultPlacementById = new Map<string, string>();
const catalogPlacementsById = new Map<string, { placement: string; name: string }[]>();
for (const [key, items] of Object.entries(catalog)) {
  const placement = catalogKeyToPlacement(key);
  for (const item of items ?? []) {
    if (!item?.id) continue;
    defaultPlacementById.set(item.id, placement);
    const entry = { placement, name: item.name };
    const list = catalogPlacementsById.get(item.id);
    if (list) list.push(entry);
    else catalogPlacementsById.set(item.id, [entry]);
  }
}

let brandIndex: ReturnType<typeof buildBrandIndex> | null = null;
function generalBrandIndex() {
  brandIndex ??= buildBrandIndex(
    (function* () {
      for (const [key, items] of Object.entries(catalog)) {
        const [sec, aisle] = catalogKeyToPlacement(key).split(":");
        if (sec !== "general" || !aisle) continue;
        for (const item of items ?? []) if (item?.name) yield { name: item.name, aisle };
      }
    })()
  );
  return brandIndex;
}

/** Where the item goes when nobody placed it; a party item lands in the Celebrations aisle its name fits. */
export function defaultPlacementKey(item: MenuItem): string {
  return sortPartyPlacement(currentPlacement(guessPlacementKey(item)), item.name);
}

function guessPlacementKey(item: MenuItem): string {
  const fromCatalog = defaultPlacementById.get(item.id);
  if (fromCatalog) return fromCatalog;
  // Rows the POS bridge adds may name their aisle directly: "general:snacks".
  if (/^[a-z0-9-]+:[a-z0-9-]+$/.test(item.category_id)) return item.category_id;
  const section = isSectionSlug(item.category_id)
    ? item.category_id
    : assignSection(item.name, item.category_id.split(",").filter(Boolean));
  if (section === "bakery") {
    const aisle = bakeryAisleForItem(item.name);
    return aisle ? `bakery:${aisle}` : "bakery";
  }
  if (section === "sweets") return `sweets:${sweetsAisleForItem(item.name)}`;
  // A drink from the POS comes with only "beverage"; without an aisle it showed on no aisle page.
  if (section === "beverage") return `beverage:${beverageAisleFor(item.name)}`;
  if (section === "general") {
    const aisle = guessGeneralAisle(item, generalBrandIndex());
    return aisle ? `general:${aisle}` : section;
  }
  return section;
}

export function effectivePlacementKey(item: MenuItem, vis: StoreVisibility): string {
  const moved = movedKey(vis, item.id);
  return moved ? sortPartyPlacement(moved, item.name) : defaultPlacementKey(item);
}

/**
 * Every placement whose itemsForPlacement() list would include this id, found
 * without building those lists. Lets a single-product lookup skip the aisles
 * that cannot contain it.
 */
export function placementsForItem(id: string, vis: StoreVisibility, menuItems: MenuItem[] = []): Set<string> {
  const placements = new Set<string>();
  const moved = movedKey(vis, id);
  for (const { placement, name } of catalogPlacementsById.get(id) ?? []) {
    placements.add(sortPartyPlacement(moved || placement, name));
  }
  for (const item of menuItems) {
    if (item.id === id) placements.add(effectivePlacementKey(item, vis));
  }
  return placements;
}

function uniqueItems(items: MenuItem[]): MenuItem[] {
  const seen = new Set<string>();
  const out: MenuItem[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push({
      ...item,
      price: Number(item.price),
      is_available: item.is_available !== false,
    });
  }
  return out;
}

export function countCatalogProducts(
  section: string,
  hiddenItemIds: string[] = [],
  hiddenAisles: string[] = [],
  requirePhoto = false
): number {
  const hiddenIds = new Set(hiddenItemIds);
  const hiddenAisle = new Set(hiddenAisles);
  const seen = new Set<string>();
  for (const [key, items] of Object.entries(catalog)) {
    const placement = catalogKeyToPlacement(key);
    if (placement.split(":")[0] !== section) continue;
    for (const item of items ?? []) {
      const aisle = sortPartyPlacement(placement, item?.name).split(":")[1] ?? "";
      if (aisle && hiddenAisle.has(aisle)) continue;
      if (!item?.id || seen.has(item.id) || hiddenIds.has(item.id) || item.is_hidden) continue;
      if (requirePhoto && !hasCatalogPhoto(item) && !keepsComingSoonCards(aisle)) continue;
      seen.add(item.id);
    }
  }
  return seen.size;
}

export function itemsForPlacement(
  placement: string,
  vis: StoreVisibility,
  menuItems: MenuItem[] = []
): MenuItem[] {
  const fromCatalog: MenuItem[] = [];
  for (const [key, items] of Object.entries(catalog)) {
    const fallback = catalogKeyToPlacement(key);
    for (const item of items ?? []) {
      if (sortPartyPlacement(movedKey(vis, item.id) || fallback, item.name) === placement) {
        fromCatalog.push(item);
      }
    }
  }
  const fromMenu = menuItems.filter((item) => effectivePlacementKey(item, vis) === placement);
  return uniqueItems([...fromCatalog, ...fromMenu]);
}

/** Sections whose own page lists the products of their aisles too (Celebrations: gift boxes and party items together). */
const SECTION_PAGE_LISTS_AISLES = new Set(["celebrations"]);

/**
 * The products a section's own page lists: those placed on the section itself, and for Celebrations also
 * those in its visible aisles. `sectionMenu` is the section's menu rows, `allMenu` every menu row (a POS row
 * placed in an aisle may belong to another section's menu).
 */
export function itemsForSectionPage(
  section: string,
  vis: StoreVisibility,
  sectionMenu: MenuItem[] = [],
  allMenu: MenuItem[] = []
): MenuItem[] {
  const own = itemsForPlacement(section, vis, sectionMenu);
  if (!SECTION_PAGE_LISTS_AISLES.has(section)) return own;
  const fromAisles = listAisles(vis, section)
    .filter((aisle) => !aisle.hidden)
    .flatMap((aisle) => itemsForPlacement(`${section}:${aisle.slug}`, vis, allMenu));
  return uniqueItems([...own, ...fromAisles]);
}

export function filterByPlacement(
  items: MenuItem[],
  placement: string,
  vis: StoreVisibility,
  fallback: (item: MenuItem) => boolean
): MenuItem[] {
  return items.filter((item) => {
    const key = movedKey(vis, item.id);
    if (key) return sortPartyPlacement(key, item.name) === placement;
    return fallback(item);
  });
}

