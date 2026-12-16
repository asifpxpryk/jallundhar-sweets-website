import rules from "@/data/own-products.json";
import type { MenuItem } from "@/lib/types";

/**
 * Jallundhar makes its own sweets, bakery and snack-counter food (and some dairy, listed by id).
 * Everything else (chocolates, drinks, groceries, other dairy) is another company's product that the shop only sells,
 * so it must never be called "ours", "from Jallundhar" or carry the Jallundhar brand.
 */
const OWN_SECTIONS = new Set<string>(rules.ownSections);
const OWN_DAIRY_IDS = new Set<string>(rules.ownDairyIds);
const OUTSIDE_BRAND_WORDS = new Set<string>(rules.outsideBrandWords.map((word) => word.toLowerCase()));

function firstWord(name: string) {
  return name.trim().toLowerCase().split(/[^a-z0-9]+/)[0] ?? "";
}

export function isOwnProduct(item: Pick<MenuItem, "id" | "name" | "company">, sectionSlug: string): boolean {
  const company = item.company?.trim();
  if (company && !/other|unbranded/i.test(company)) return /jallundhar/i.test(company);
  if (OWN_SECTIONS.has(sectionSlug)) return !OUTSIDE_BRAND_WORDS.has(firstWord(item.name));
  if (sectionSlug === "dairy") return OWN_DAIRY_IDS.has(item.id);
  return false;
}
