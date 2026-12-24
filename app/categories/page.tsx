import CategoryNav from "@/components/CategoryNav";
import BackLink from "@/components/BackLink";
import HomeDoors from "@/components/HomeDoors";
import { OG_DEFAULTS } from "@/lib/seo";

const title = "All Categories – Bakery, Sweets & More | Jallundhar Sweets & Bakers";
const description =
  "Bakery, sweets, snacks, dairy, drinks and groceries at Jallundhar Sweets & Bakers. Order online or on WhatsApp.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/categories" },
  openGraph: { ...OG_DEFAULTS, title, description, url: "/categories" },
};

export default function CategoriesPage() {
  return (
    <div className="py-6">
      <div className="mx-auto flex max-w-6xl items-center px-4 sm:px-6">
        <h1 className="flex-1 font-display text-2xl font-bold text-maroon-800">
          All Categories
        </h1>
        <BackLink />
      </div>
      <CategoryNav />
      <HomeDoors />
    </div>
  );
}
