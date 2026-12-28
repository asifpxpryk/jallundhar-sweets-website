import ShelfPage from "@/components/ShelfPage";
import { OG_DEFAULTS } from "@/lib/seo";
import { SITE_CITY, SITE_NAME } from "@/lib/site";
import { loadNewArrivalItems } from "@/lib/shelfItems";

export const revalidate = 604800;

const title = `New Arrivals in ${SITE_CITY} | ${SITE_NAME}`;
const description =
  "The newest products at Jallundhar Sweets & Bakers. Order online or on WhatsApp.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/new-arrivals" },
  openGraph: { ...OG_DEFAULTS, title, description, url: "/new-arrivals" },
};

/** Every product ticked "New arrival" in the admin or the shop POS, except those on deal. */
export default async function NewArrivalsPage() {
  const items = await loadNewArrivalItems();
  return (
    <ShelfPage
      title="New Arrivals"
      items={items}
      shelf="new"
      emptyText="No new arrivals right now. Please check back soon."
    />
  );
}
