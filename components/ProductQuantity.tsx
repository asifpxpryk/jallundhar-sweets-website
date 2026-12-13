"use client";

import { useEffect } from "react";
import { productLine } from "@/lib/cartLine";
import { trackAddToCart } from "@/lib/metaPixel";
import { isWeighedSweet } from "@/lib/sweetWeight";
import type { MenuItem } from "@/lib/types";
import { useCart } from "./CartContext";
import SweetWeightButtons from "./SweetWeightButtons";

type Variant = NonNullable<MenuItem["variants"]>[number];

const MAX_QTY = 99;

export default function ProductQuantity({
  item,
  selected,
  appearance = "card",
  onCountChange,
}: {
  item: MenuItem;
  selected?: Variant;
  appearance?: "card" | "detail" | "inline";
  onCountChange?: (count: number) => void;
}) {
  const { add, lines } = useCart();
  const line = productLine(item, selected);
  const inStock = line.is_available !== false;
  const cartQty = lines.find((entry) => entry.id === line.id)?.quantity ?? 0;

  // The product page's Buy Now orders what is already in the cart (at least one).
  useEffect(() => {
    onCountChange?.(cartQty);
  }, [cartQty, onCountChange]);

  function addOne() {
    if (!inStock) return;
    add(line);
    trackAddToCart({
      content_ids: [String(line.id)],
      content_name: line.name,
      value: line.price,
      contents: [{ id: String(line.id), quantity: 1, item_price: line.price }],
    });
  }

  if (!selected && isWeighedSweet(item)) return <SweetWeightButtons line={line} appearance={appearance} />;

  if (appearance === "card") {
    if (!inStock) {
      return (
        <button
          type="button"
          disabled
          className="mt-3 min-h-11 w-full cursor-not-allowed rounded-xl bg-maroon-200 px-3 py-2.5 text-sm font-semibold text-maroon-800/70"
        >
          Out of stock
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={addOne}
        aria-label={`Add ${line.name} to cart`}
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-800 px-3 text-[13px] font-semibold text-white shadow-[0_10px_18px_-12px_rgba(74,21,26,0.95)] transition hover:bg-maroon-900 active:translate-y-px sm:text-sm"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 6h15l-1.5 9h-12L5 3H2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="18" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        Add to cart
      </button>
    );
  }

  if (!inStock) {
    return (
      <button
        type="button"
        disabled
        className={
          appearance === "inline"
            ? "shrink-0 rounded-full bg-maroon-300 px-2.5 py-1 text-xs font-semibold text-white"
            : "mt-3 min-h-11 w-full cursor-not-allowed rounded-lg bg-maroon-300 px-3 py-2.5 text-sm font-semibold text-white"
        }
      >
        Out of stock
      </button>
    );
  }

  // One button (just a plus in search results): each tap puts one more in the cart. Taking items out is done in the cart itself.
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={addOne}
        disabled={cartQty >= MAX_QTY}
        aria-label={`Add ${line.name} to cart`}
        className={
          appearance === "detail"
            ? "inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-xl bg-maroon-800 px-5 text-sm font-semibold text-white transition hover:bg-maroon-900 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            : "flex h-10 w-10 items-center justify-center rounded-full bg-maroon-800 font-semibold text-white transition hover:bg-maroon-900 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {appearance === "detail" ? "Add" : null}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {cartQty > 0 ? (
        <span
          aria-live="polite"
          aria-label={`${line.name} quantity ${cartQty}`}
          className="pointer-events-none absolute -right-1 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold leading-none text-maroon-900 ring-2 ring-white"
        >
          {cartQty}
        </span>
      ) : null}
    </div>
  );
}
