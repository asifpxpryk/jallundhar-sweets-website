import legacySlugs from "@/data/product-legacy-slugs.json";
import { listAisles, listSections } from "@/lib/categoryCatalog";
import { itemsForPlacement } from "@/lib/itemPlacement";
import { applyMenuOverrides } from "@/lib/loadAisleItems";
import { loadAllMenuItemsCached, loadListingRows, loadMenu } from "@/lib/loadMenu";
import { LOOSE_PACK_AISLES } from "@/lib/loosePacks";
import { canonicalSlugFor, loadSlugIndex } from "@/lib/productSlugIndex";
import { homeShelf, loadStoreVisibility } from "@/lib/storeVisibility";

/**
 * Every /product/<segment> the shop can open now, by slug, id or old address. custom-worker.js answers 404
 * for a segment that isn't here, so this must hold everything lib/product.ts (loadProduct) finds: keep the
 * two in step.
 */
export async function loadProductLinks(): Promise<string[]> {
  const [index, rows, overrides, categories, visibility] = await Promise.all([
    loadSlugIndex(),
    loadListingRows(),
    loadAllMenuItemsCached(),
    loadMenu(),
    loadStoreVisibility(),
  ]);
  // Without the database rows the menu falls back to a bundled copy; never publish a list made from that.
  if (!rows.length) throw new Error("Menu rows unavailable");

  const products = new Map<string, { id: string; name: string; category_id?: string }>();
  for (const aisle of LOOSE_PACK_AISLES) for (const item of aisle.items) products.set(item.id, item);
  for (const section of listSections(visibility)) {
    if (section.hidden) continue;
    const aisles = listAisles(visibility, section.slug).filter((aisle) => !aisle.hidden);
    for (const key of [section.slug, ...aisles.map((aisle) => `${section.slug}:${aisle.slug}`)]) {
      const items = applyMenuOverrides(
        itemsForPlacement(key, visibility, overrides),
        overrides,
        false,
        visibility.hiddenItemIds,
        visibility.bestsellerIds,
        homeShelf(visibility)
      );
      for (const item of items) products.set(item.id, item);
    }
    for (const item of categories.find((category) => category.slug === section.slug)?.items ?? []) {
      products.set(item.id, item);
      for (const variant of item.variants ?? []) {
        products.set(variant.id, { id: variant.id, name: `${item.name} (${variant.label})`, category_id: item.category_id });
      }
    }
  }

  const links = new Set<string>();
  for (const item of products.values()) links.add(item.id).add(await canonicalSlugFor(item));
  for (const [slug, id] of Object.entries(index.bySlug)) if (products.has(id)) links.add(slug);
  for (const [id, slug] of Object.entries(legacySlugs as Record<string, string>)) {
    // Old ids are redirected by middleware.ts whether or not the product is still sold.
    links.add(id);
    if (products.has(id)) links.add(slug);
  }
  return [...links];
}
