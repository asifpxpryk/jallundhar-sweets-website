/**
 * Shown on POS-linked items (menu_items.pos_linked) in the admin editors. Their price, Hide and
 * Out of stock come from the shop POS (see lib/posLink.ts), so the website can't change them; this
 * says where to change them instead of leaving a field that silently ignores edits.
 */
export const POS_LOCK_HINT =
  "Price, Hide and Out of stock come from POS Pro. Change them in POS Pro; the website updates by itself, usually within 20 minutes.";

export const POS_LOCKED_INPUT = "cursor-not-allowed bg-gold-50 text-maroon-700/70";

export default function PosLockNote({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`${compact ? "mt-1 text-[10px]" : "text-xs"} text-maroon-700/80`}>{POS_LOCK_HINT}</p>
  );
}
