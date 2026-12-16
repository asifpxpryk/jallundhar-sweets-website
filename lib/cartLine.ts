import { dealPrice } from "@/lib/dealPrice";
import { parseSizeLineId, sizeChoices } from "@/lib/itemSizes";
import { activePosDeal } from "@/lib/posDeal";
import { customerProductName } from "@/lib/productName";
import type { MenuItem } from "@/lib/types";

type Variant = NonNullable<MenuItem["variants"]>[number];

/** A running shop (POS) deal sells at its price; otherwise a deal whose label is only a number sells at that number. */
export function withDealPrice(item: MenuItem, now: number = Date.now()): MenuItem {
  const pos = activePosDeal(item, now);
  if (pos) return pos.price === item.price ? item : { ...item, price: pos.price };
  if (!item.is_deal) return item;
  const sale = dealPrice(item.deal_label);
  if (sale == null || sale === item.price) return item;
  return { ...item, price: sale };
}

/**
 * What goes into the cart for a product (or one of its sizes): shopper name and selling price.
 * A product with extra sizes (lib/itemSizes) names its own size too, e.g. "Coconut Bar (1 bar)".
 */
export function productLine(item: MenuItem, selected?: Variant): MenuItem {
  const baseSize = !selected ? sizeChoices(item).find((choice) => choice.base) : undefined;
  const label = selected?.label ?? baseSize?.label;
  const name = customerProductName(label ? `${item.name} (${label})` : item.name, item.category_id);
  if (!selected) return { ...withDealPrice(item), name };
  if (parseSizeLineId(selected.id)) {
    // An extra size sells at its own price: the product's deals and size list don't carry over.
    const {
      sizes: _sizes,
      pos_deal_price: _posPrice,
      pos_deal_label: _posLabel,
      pos_deal_ends_at: _posEnds,
      is_deal: _deal,
      deal_label: _dealLabel,
      ...plain
    } = item;
    return {
      ...plain,
      id: selected.id,
      name,
      price: selected.price,
      is_available: selected.is_available !== false,
    };
  }
  return {
    ...item,
    id: selected.id,
    name,
    price: selected.price,
    is_available: selected.is_available !== false,
  };
}
