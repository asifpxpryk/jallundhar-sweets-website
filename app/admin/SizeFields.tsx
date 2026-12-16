import { sizesText } from "@/lib/itemSizes";
import { isWeighedSweet } from "@/lib/sweetWeight";
import type { MenuItem } from "@/lib/types";

/**
 * Extra sizes a product is sold in (lib/itemSizes), e.g. a bar that also comes as a 1 kg pack.
 * Not shown for size groups (pizzas) or loose mithai sold by weight, which have their own sizes.
 */
export default function SizeFields({ item, compact = false }: { item: MenuItem; compact?: boolean }) {
  if (item.variants?.length || isWeighedSweet(item)) return null;
  const label = compact ? "mt-2 block text-[11px] text-maroon-800" : "text-sm text-maroon-800";
  const box = compact
    ? "mt-0.5 w-full rounded-lg border border-gold-200 px-2 py-1 text-sm"
    : "mt-1 w-full rounded-xl border border-gold-200 px-3 py-2";
  return (
    <>
      <input type="hidden" name="sizes_field" value="1" />
      <label className={label}>
        Price above is for
        <input
          name="size_base"
          maxLength={30}
          defaultValue={item.sizes?.base ?? ""}
          placeholder="e.g. 1 bar"
          className={box}
        />
      </label>
      <label className={label}>
        Other sizes, one per line
        <textarea
          name="size_extra"
          rows={2}
          defaultValue={sizesText(item.sizes)}
          placeholder="e.g. 1 kg pack = 3150"
          className={`${box} resize-y`}
        />
      </label>
    </>
  );
}
