import { hasCatalogPhoto } from "@/lib/catalogPhoto";
import { loadSearchCatalog } from "@/lib/searchCatalog";
import type { MenuItem } from "@/lib/types";

/** Every product a home shelf's "View All" page lists: the flagged ones, once each, with a photo. */
export async function loadShelfItems(flag: (item: MenuItem) => boolean): Promise<MenuItem[]> {
  const catalog = await loadSearchCatalog();
  const seen = new Set<string>();
  const out: MenuItem[] = [];
  for (const category of catalog) {
    for (const item of category.items) {
      if (!flag(item)) continue;
      if (item.preview_only || item.is_hidden || !hasCatalogPhoto(item)) continue;
      const key = item.name.toLowerCase().replace(/\s+/g, " ").trim();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}
