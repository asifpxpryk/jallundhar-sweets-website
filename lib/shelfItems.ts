import { loadSearchCatalog } from "@/lib/searchCatalog";
import { dealNames, isNewArrival, pickShelfItems } from "@/lib/shelfRules";
import type { MenuItem } from "@/lib/types";

/** Every product a home shelf's "View All" page lists: the flagged ones, once each, with a photo. */
export async function loadShelfItems(flag: (item: MenuItem) => boolean): Promise<MenuItem[]> {
  return pickShelfItems(await loadSearchCatalog(), flag);
}

/** The New Arrivals list: ticked "New arrival" and not on deal (deals list under Website Special Deals). */
export async function loadNewArrivalItems(now: number = Date.now()): Promise<MenuItem[]> {
  const catalog = await loadSearchCatalog();
  const onDeal = dealNames(catalog.flatMap((category) => category.items), now);
  return pickShelfItems(catalog, (item) => isNewArrival(item, onDeal, now));
}
