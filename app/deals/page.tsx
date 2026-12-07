import BackLink from "@/components/BackLink";
import ProductCard from "@/components/ProductCard";
import { hasCatalogPhoto } from "@/lib/catalogPhoto";
import { activePosDeal } from "@/lib/posDeal";
import { loadSearchCatalog } from "@/lib/searchCatalog";
import type { MenuItem } from "@/lib/types";

export const revalidate = 604800;

export const metadata = {
  title: "Website Special Deals in Rahim Yar Khan | Jallundhar Sweets & Bakers",
  description:
    "Every product on offer at Jallundhar Sweets & Bakers, Shahi Road, Rahim Yar Khan. Order online or on WhatsApp.",
  alternates: { canonical: "/deals" },
};

/** Every product on deal (a website deal or a running shop offer), once each, with a photo. */
async function dealItems(): Promise<MenuItem[]> {
  const catalog = await loadSearchCatalog();
  const seen = new Set<string>();
  const out: MenuItem[] = [];
  for (const category of catalog) {
    for (const item of category.items) {
      if (!(item.is_deal || activePosDeal(item))) continue;
      if (item.preview_only || item.is_hidden || !hasCatalogPhoto(item)) continue;
      const key = item.name.toLowerCase().replace(/\s+/g, " ").trim();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export default async function DealsPage() {
  const items = await dealItems();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <h1 className="royal-title flex-1 text-2xl font-bold text-maroon-800">
          Website Special Deals{" "}
          <span className="text-base font-semibold text-maroon-700/70">({items.length})</span>
        </h1>
        <BackLink />
      </div>
      {items.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-gold-200 bg-white p-4 text-sm text-maroon-700/70">
          No deals running right now. Please check back soon.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {items.map((item, index) => (
            <ProductCard key={item.id} item={item} priority={index < 4} shelf="deal" />
          ))}
        </div>
      )}
    </div>
  );
}
