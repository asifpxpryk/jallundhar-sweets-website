import { SITE_WHATSAPP_URL } from "@/lib/site";

export type IntroPart = string | { label: string; href: string };

/** Short intro card under a category page's heading. */
export type CategoryIntro = {
  title: string;
  /** Plain text and links, in reading order. */
  body: IntroPart[];
  photo: { src: string; alt: string };
};

/**
 * Keyed by page path. Only pages listed here get an intro (Celebrations has none: the owner wants no helper text there).
 * Say only what is true of Jallundhar itself, leave the city and street out, and don't list products: they are right below.
 */
const CATEGORY_INTROS: Record<string, CategoryIntro> = {
  "/sweets": {
    title: "Someone is always sent for the mithai",
    body: [
      "A result comes out, a wedding date is fixed, a baby comes home, and before the phone calls are done someone has gone for mithai. Families have been sending that someone to Jallundhar since 1959. The mithai here is our own make. Order it by the half kilo or the kilo.",
    ],
    photo: { src: "/category-intros/sweets.webp", alt: "Tray of assorted mithai beside a Jallundhar box and ribbon" },
  },
  "/bakery": {
    title: "Open before breakfast, closed long after chai",
    // The hours are SHOP_HOURS in lib/site.ts; the test fails when they change and this text doesn't.
    body: [
      "Our shutters go up at seven in the morning and come down at two at night. That is nineteen hours of people coming in for the breakfast loaf, rusk to dip in chai, or a plain cake to keep for whoever drops by. What we bake carries our name. Anything from another company carries theirs.",
    ],
    photo: { src: "/category-intros/bakery.webp", alt: "The Jallundhar shop lit up at night" },
  },
  "/bakery/cream-cakes": {
    title: "Tell us whose cake it is",
    body: [
      "One of our cakes said Happy Birthday Dad and, just below, please stop smoking. Another said Umrah Mubarak, with a prayer mat and tasbeeh on top. ",
      { label: "Send us your words on WhatsApp", href: SITE_WHATSAPP_URL },
      " with the date and size, and we will agree the design and price with you first. For a birthday that needs no planning, order one of the cream cakes below.",
    ],
    photo: { src: "/category-intros/cream-cakes.webp", alt: "White Umrah Mubarak cake with a prayer mat and tasbeeh, made by Jallundhar" },
  },
};

export function categoryIntro(path: string): CategoryIntro | null {
  return Object.hasOwn(CATEGORY_INTROS, path) ? CATEGORY_INTROS[path] : null;
}

export function categoryIntroPaths(): string[] {
  return Object.keys(CATEGORY_INTROS);
}
