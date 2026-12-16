import ShelfPage from "@/components/ShelfPage";
import { loadShelfItems } from "@/lib/shelfItems";
import { hasDeal } from "@/lib/shelfRules";

export const revalidate = 604800;

export const metadata = {
  title: "Website Special Deals in Rahim Yar Khan | Jallundhar Sweets & Bakers",
  description:
    "Every product on offer at Jallundhar Sweets & Bakers, Shahi Road, Rahim Yar Khan. Order online or on WhatsApp.",
  alternates: { canonical: "/deals" },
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
