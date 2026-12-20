/**
 * Aisles inside Celebrations. Party Items holds the shop's party goods (balloons, candles, caps, banners,
 * tokri baskets...). The POS bridge puts every product of the shop's "Party Items" category here, because
 * it places a product in the website aisle named like its shop category; the name must stay "Party Items".
 */
export const CELEBRATIONS_AISLES: { slug: string; name: string; image?: string }[] = [
  { slug: "party-items", name: "Party Items", image: "/general-aisles/party-supplies.webp" },
];

export function isCelebrationsAisle(value: string): boolean {
  return CELEBRATIONS_AISLES.some((aisle) => aisle.slug === value);
}

/**
 * Placements that moved to another aisle. General's "Party Supplies" aisle became Celebrations > Party Items,
 * so a product placed there earlier (by the admin, the POS or the name guess) now shows in Celebrations.
 */
const MOVED_PLACEMENTS: Record<string, string> = {
  "general:party-supplies": "celebrations:party-items",
};

/** The placement as it is now ("general:party-supplies" is "celebrations:party-items"). */
export function currentPlacement(key: string): string {
  return MOVED_PLACEMENTS[key] ?? key;
}
