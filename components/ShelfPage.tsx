import BackLink from "@/components/BackLink";
import ProductCard from "@/components/ProductCard";
import type { MenuItem } from "@/lib/types";

/** The full list behind a home page shelf (New Arrivals, Website Special Deals). */
export default function ShelfPage({
  title,
  items,
  shelf,
  emptyText,
}: {
  title: string;
  items: MenuItem[];
  shelf: "new" | "deal";
  emptyText: string;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <h1 className="royal-title flex-1 text-2xl font-bold text-maroon-800">
          {title} <span className="text-base font-semibold text-maroon-700/70">({items.length})</span>
        </h1>
        <BackLink />
      </div>
      {items.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-gold-200 bg-white p-4 text-sm text-maroon-700/70">{emptyText}</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {items.map((item, index) => (
            <ProductCard key={item.id} item={item} priority={index < 4} shelf={shelf} />
          ))}
        </div>
      )}
    </div>
  );
}
