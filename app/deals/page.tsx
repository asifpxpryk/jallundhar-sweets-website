import ShelfPage from "@/components/ShelfPage";
import { OG_DEFAULTS } from "@/lib/seo";
import { SITE_CITY, SITE_NAME } from "@/lib/site";
import { loadShelfItems } from "@/lib/shelfItems";
import { hasDeal } from "@/lib/shelfRules";

export const revalidate = 604800;

const title = `Website Special Deals in ${SITE_CITY} | ${SITE_NAME}`;
const description =
  "Every product on offer at Jallundhar Sweets & Bakers. Order online or on WhatsApp.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/deals" },
  openGraph: { ...OG_DEFAULTS, title, description, url: "/deals" },
};

/** Every product on deal: a website deal or a running shop offer. */
export default async function DealsPage() {
  const items = await loadShelfItems((item) => hasDeal(item));
  return (
    <ShelfPage
      title="Website Special Deals"
      items={items}
      shelf="deal"
      emptyText="No deals running right now. Please check back soon."
    />
  );
}
