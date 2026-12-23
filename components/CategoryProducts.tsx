import type { ReactNode } from "react";
import Image from "next/image";
import { hasCatalogPhoto, keepsComingSoonCards } from "@/lib/catalogPhoto";
import type { MenuItem } from "@/lib/types";
import BackLink from "./BackLink";
import HashScroll from "./HashScroll";
import CategoryProductGrid from "./CategoryProductGrid";
import { CategoryProductCount } from "./CategoryCatalogBar";
import { categoryIntro } from "@/lib/categoryIntros";

/** Sections shot in our own shop: their photos are the real product, so no "illustration" note. */
const OWN_PHOTO_SECTIONS = new Set(["sweets", "bakery"]);

/** Sections whose pages carry no helper line at all (the owner asked for Celebrations to have none). */
const NO_HELPER_TEXT_SECTIONS = new Set(["celebrations"]);

export default function CategoryProducts({
  name,
  items,
  image,
  extra,
  hasExtra,
  menuSlug,
  aisleSection,
  aisleSlug,
  productCount,
}: {
  name: string;
  items: MenuItem[];
  image?: string;
  extra?: ReactNode;
  hasExtra?: boolean;
  menuSlug?: string;
  aisleSection?: string;
  aisleSlug?: string;
  productCount?: number;
}) {
  const counted =
    productCount ??
    (aisleSection === "general" && !keepsComingSoonCards(aisleSlug)
      ? items.filter((item) => hasCatalogPhoto(item)).length
      : items.length);
  const intro = aisleSection ? categoryIntro(`/${aisleSection}${aisleSlug ? `/${aisleSlug}` : ""}`) : null;
  return (
    <section className="pb-10">
      <HashScroll />
      {aisleSection && (OWN_PHOTO_SECTIONS.has(aisleSection) || NO_HELPER_TEXT_SECTIONS.has(aisleSection)) ? null : (
        <p className="px-4 pt-2.5 text-center text-[11px] font-medium leading-4 text-maroon-700/60 sm:px-6 sm:text-xs">
          Images are for illustration purposes only.{" "}
          <span className="block sm:inline">Actual product may vary.</span>
        </p>
      )}
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="royal-band lk-rise flex items-center gap-3 rounded-3xl px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          {image && (
            <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#fff8f0] shadow-md ring-2 ring-gold-200">
              <Image
                src={image.split("?")[0]}
                alt={name}
                fill
                sizes="80px"
                unoptimized
                className="object-contain p-[3px]"
              />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="min-w-0 text-2xl font-bold leading-tight text-cream sm:text-3xl">
              {name}
              <span className="text-base font-semibold text-cream/75 sm:text-lg"> in Rahim Yar Khan</span>
            </h1>
            <CategoryProductCount count={counted} />
          </div>
          <BackLink />
        </div>
        {intro && (
          <p className="mt-4 max-w-4xl px-1 text-sm leading-relaxed text-maroon-800/85 sm:text-base">
            {intro.text}
            {intro.link && (
              <>
                {" "}
                {intro.link.before}
                <a
                  href={intro.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-maroon-900 underline underline-offset-2"
                >
                  {intro.link.label}
                </a>
                {intro.link.after}
              </>
            )}
          </p>
        )}
        {extra}
        <CategoryProductGrid
          items={items}
          menuSlug={menuSlug}
          hasExtra={hasExtra ?? Boolean(extra)}
          aisleSection={aisleSection}
          aisleSlug={aisleSlug}
        />
      </div>
    </section>
  );
}
