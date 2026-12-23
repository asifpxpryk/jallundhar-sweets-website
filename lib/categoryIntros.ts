import { SITE_WHATSAPP_URL } from "@/lib/site";

/** Short intro shown under a category page's heading. `link` is an optional closing sentence with a link inside it. */
export type CategoryIntro = {
  text: string;
  link?: { before: string; label: string; href: string; after: string };
};

/**
 * Keyed by page path. Only pages listed here get an intro (Celebrations has none: the owner wants no helper text there).
 * Name only products Jallundhar makes itself (data/own-products.json), and leave the city and street out.
 */
const CATEGORY_INTROS: Record<string, CategoryIntro> = {
  "/sweets": {
    text: "Mithai made the Jallundhar way since 1959. Pick everyday favourites like gulab jamun, barfi, cham cham, moti choor laddu and balu shahi, or choose sohan halwa and badam barfi for guests and gifts. There is sugar-free mithai too, and seasonal sweets when their time comes. Most sweets can be ordered in 500 g or 1 kg.",
  },
  "/bakery": {
    text: "Fresh from our own bakery: sada, milky and brown bread, sheermal and burger buns for the table, and cake rusk, bakarkhani and butter biscuits for tea time. Dry cakes come in plain, fruit, marble and sponge. For a treat, choose a cream cake, or a pastry such as chocolate, pineapple or red velvet.",
  },
  "/bakery/cream-cakes": {
    text: "Cream cakes for birthdays, anniversaries and family get-togethers. Choose from chocolate, pineapple, fudge, two in one, Kitkat and Dairy Milk. Chocolate and pineapple come in 1 pound and 2 pound, the others in 2 pound.",
    link: {
      before: "Need your own design, name or size? ",
      label: "Message us on WhatsApp",
      href: SITE_WHATSAPP_URL,
      after: " with the date and we will confirm the price.",
    },
  },
};

export function categoryIntro(path: string): CategoryIntro | null {
  return Object.hasOwn(CATEGORY_INTROS, path) ? CATEGORY_INTROS[path] : null;
}

export function categoryIntroPaths(): string[] {
  return Object.keys(CATEGORY_INTROS);
}
