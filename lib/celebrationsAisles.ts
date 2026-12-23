/**
 * Aisles inside Celebrations. The POS bridge puts every product of the shop's "Party Items" category in the
 * Party Items aisle, because it places a product in the website aisle named like its shop category; that
 * aisle's slug and name must stay "party-items" / "Party Items".
 *
 * The smaller aisles (Tokri, Candles, Balloons...) are filled by name: a product placed in Party Items whose
 * name matches an aisle's rule shows in that aisle instead (see partyAisleFor), so a new POS product sorts
 * itself. Party Items keeps what matches no rule. Boxes also takes the boxes placed on Celebrations itself
 * (the gift boxes). A product the admin places straight in a smaller aisle stays there whatever its name.
 */
export const CELEBRATIONS_AISLES: { slug: string; name: string; image?: string }[] = [
  { slug: "party-items", name: "Party Items", image: "/general-aisles/party-supplies.webp" },
  { slug: "boxes", name: "Boxes" },
  { slug: "tokri", name: "Tokri" },
  { slug: "candles", name: "Candles" },
  { slug: "balloons", name: "Balloons" },
  { slug: "decorations", name: "Banners & Decorations" },
  { slug: "party-wear", name: "Caps & Party Wear" },
  { slug: "tableware", name: "Plates, Cups & Napkins" },
  { slug: "poppers-sprays", name: "Poppers & Snow Spray" },
];

export const PARTY_ITEMS_PLACEMENT = "celebrations:party-items";
const CELEBRATIONS_PLACEMENT = "celebrations";
const BOXES_RULE = /\bbox(?:es)?\b/i;

/**
 * Name rules, checked in this order; the first that matches wins. Names come from the POS in capitals or
 * from the website in title case, with the shop's own spellings ("ballon", "jhaler", "poper").
 */
const PARTY_AISLE_RULES: { slug: string; rule: RegExp }[] = [
  { slug: "boxes", rule: BOXES_RULE },
  { slug: "tokri", rule: /\btokr[iy]s?\b|\bbaskets?\b/i },
  { slug: "balloons", rule: /\bball?oo?ns?\b/i },
  { slug: "candles", rule: /\bcandles?\b/i },
  { slug: "poppers-sprays", rule: /\bpop(?:p?ers?|s)?\b|\bspray\b|\bconfetti\b|\bsparklers?\b/i },
  {
    slug: "decorations",
    rule: /\bbanners?\b|\bjhal[ae]rs?\b|\bflags?\b|\btoppers?\b|\bbunting\b|\bgarlands?\b|\bstreamers?\b|\bdecor/i,
  },
  {
    slug: "party-wear",
    rule: /\bcaps?\b|\bhats?\b|\bmasks?\b|\bglasses\b|\bhair ?bands?\b|\bsash\b|\bcrowns?\b|\btiaras?\b/i,
  },
  { slug: "tableware", rule: /\bplates?\b|\bcups?\b|\bspoons?\b|\bnapkins?\b|\bforks?\b|\btissues?\b/i },
];

/** The smaller Celebrations aisle a party product belongs in by its name; null keeps it in Party Items. */
export function partyAisleFor(name: string | null | undefined): string | null {
  const text = (name ?? "").replace(/[_-]+/g, " ");
  if (!text.trim()) return null;
  return PARTY_AISLE_RULES.find(({ rule }) => rule.test(text))?.slug ?? null;
}

/**
 * A product placed in Party Items moves to the smaller aisle its name fits, and a box placed on Celebrations
 * itself (a gift box) moves to Boxes; every other placement stays.
 */
export function sortPartyPlacement(key: string, name: string | null | undefined): string {
  if (key === CELEBRATIONS_PLACEMENT) {
    return BOXES_RULE.test((name ?? "").replace(/[_-]+/g, " ")) ? "celebrations:boxes" : key;
  }
  if (key !== PARTY_ITEMS_PLACEMENT) return key;
  const aisle = partyAisleFor(name);
  return aisle ? `celebrations:${aisle}` : key;
}

export function isCelebrationsAisle(value: string): boolean {
  return CELEBRATIONS_AISLES.some((aisle) => aisle.slug === value);
}

/**
 * Placements that moved to another aisle. General's "Party Supplies" aisle became Celebrations > Party Items,
 * so a product placed there earlier (by the admin, the POS or the name guess) now shows in Celebrations.
 */
const MOVED_PLACEMENTS: Record<string, string> = {
  "general:party-supplies": PARTY_ITEMS_PLACEMENT,
};

/** The placement as it is now ("general:party-supplies" is "celebrations:party-items"). */
export function currentPlacement(key: string): string {
  return MOVED_PLACEMENTS[key] ?? key;
}
