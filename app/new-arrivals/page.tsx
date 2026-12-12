import ShelfPage from "@/components/ShelfPage";
import { loadShelfItems } from "@/lib/shelfItems";

export const revalidate = 604800;

export const metadata = {
  title: "New Arrivals in Rahim Yar Khan | Jallundhar Sweets & Bakers",
  description:
    "The newest products at Jallundhar Sweets & Bakers, Shahi Road, Rahim Yar Khan. Order online or on WhatsApp.",
  alternates: { canonical: "/new-arrivals" },
};

/** Every product ticked "New arrival" in the admin or the shop POS. */
export default async function NewArrivalsPage() {
  const items = await loadShelfItems((item) => Boolean(item.is_new_arrival));
  return (
    <ShelfPage
      title="New Arrivals"
      items={items}
      shelf="new"
      emptyText="No new arrivals right now. Please check back soon."
    />
  );
}
