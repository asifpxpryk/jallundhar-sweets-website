import type { MetadataRoute } from "next";
import { listAisles, listSections } from "@/lib/categoryCatalog";
import { LOOSE_PACK_AISLES, LOOSE_PACK_SECTION } from "@/lib/loosePacks";
import { catalogFromRows, loadListingRows } from "@/lib/loadMenu";
import { searchCatalogFrom } from "@/lib/searchCatalog";
import { SITE_URL } from "@/lib/site";
import { PRODUCT_CANONICAL_ALIASES } from "@/lib/seo";
import { slugIndexOf } from "@/lib/productSlugIndex";
import { emptySectionSlugsIn } from "@/lib/emptySections";

export const revalidate = 604800;

type Entry = { priority: number; changeFrequency: "daily" | "weekly" };

/**
 * The menu is read once and everything below is worked out from that one copy. React's `cache` does not
 * work outside pages, so asking for the catalogue, the slugs and the empty sections separately read all
 * 4,300 rows about six times in one request, and the Worker sometimes ran out of its limits: Google got
 * an error instead of the sitemap. custom-worker.js also answers with the last saved copy while a new
 * one is built (lib/staleCopy.ts).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { visibility, categories, overrides } = await catalogFromRows(await loadListingRows(), "cached");
  const catalog = searchCatalogFrom(visibility, categories, overrides);
  const slugs = slugIndexOf(catalog);
  const empty = new Set(emptySectionSlugsIn(catalog));
  const paths = new Map<string, Entry>([
    ["/", { priority: 1, changeFrequency: "daily" }],
    ["/categories", { priority: 0.6, changeFrequency: "weekly" }],
    ["/deals", { priority: 0.6, changeFrequency: "daily" }],
    ["/new-arrivals", { priority: 0.6, changeFrequency: "daily" }],
    ["/visit", { priority: 0.7, changeFrequency: "weekly" }],
    ["/live-kitchen", { priority: 0.9, changeFrequency: "daily" }],
    ["/return-policy", { priority: 0.3, changeFrequency: "weekly" }],
  ]);

  for (const section of listSections(visibility)) {
    if (section.hidden || empty.has(section.slug)) continue;
    const key = section.slug === "bakery" || section.slug === "sweets";
    paths.set(section.href, { priority: key ? 0.9 : 0.8, changeFrequency: "daily" });
    for (const aisle of listAisles(visibility, section.slug)) {
      if (aisle.hidden) continue;
      if (!paths.has(aisle.href)) paths.set(aisle.href, { priority: key ? 0.8 : 0.7, changeFrequency: "daily" });
    }
  }

  paths.set(LOOSE_PACK_SECTION.href, { priority: 0.8, changeFrequency: "daily" });
  for (const aisle of LOOSE_PACK_AISLES) {
    paths.set(aisle.href, { priority: 0.7, changeFrequency: "daily" });
  }

  for (const category of catalog) {
    const key = category.slug === "bakery" || category.slug === "sweets";
    for (const item of category.items) {
      if (!item.id || item.preview_only || item.is_hidden || PRODUCT_CANONICAL_ALIASES[item.id]) continue;
      const slug = slugs.byId[item.id];
      if (!slug) continue;
      const path = `/product/${slug}`;
      if (paths.has(path)) continue;
      paths.set(path, { priority: key ? 0.7 : 0.5, changeFrequency: "weekly" });
    }
  }

  return [...paths].map(([path, entry]) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
