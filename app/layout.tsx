import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import VisitBeacon from "@/components/VisitBeacon";
import MetaPixel from "@/components/MetaPixel";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import ProtectImages from "@/components/ProtectImages";
import StorefrontShell from "@/components/StorefrontShell";
import LocalBusinessJsonLd from "@/components/LocalBusinessJsonLd";
import { listAisles, listSections } from "@/lib/categoryCatalog";
import { loadStoreVisibility, visibleSections } from "@/lib/storeVisibility";
import { isNestedSection } from "@/lib/sections";
import { loadEmptySectionSlugs } from "@/lib/emptySections";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-poppins", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-royal", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: "food",
  formatDetection: { telephone: true },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Jallundhar",
  },
  other: { "mobile-web-app-capable": "yes" },
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    // Title, description and image come from each page's own openGraph; set here, every page was shared as the home page.
    card: "summary_large_image",
  },
  icons: {
    icon: [
      { url: "/favicon-32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48.png?v=3", sizes: "48x48", type: "image/png" },
      { url: "/pwa/icon-192.png?v=4", sizes: "192x192", type: "image/png" },
      { url: "/pwa/icon-512.png?v=4", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon-32.png?v=3",
  },
};

export const viewport: Viewport = {
  themeColor: "#7a1f25",
  // The design is light only. Without this, phone browsers with a dark mode (Chrome "Darken websites",
  // Samsung Internet) repaint the cream/maroon colours themselves and the pages look muddy.
  colorScheme: "only light",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [visibility, emptySections] = await Promise.all([loadStoreVisibility(), loadEmptySectionSlugs()]);
  const empty = new Set(emptySections);
  const sections = listSections(visibility);
  const aisles = sections.flatMap((section) =>
    listAisles(visibility, section.slug).map((aisle) => ({
      section: section.slug,
      slug: aisle.slug,
      name: aisle.name,
    }))
  );
  return (
    <html lang="en" className={`${poppins.variable} ${playfair.variable}`}>
      <body className="font-display text-maroon-900 antialiased">
        <LocalBusinessJsonLd />
        <ProtectImages />
        <StorefrontShell
          hiddenSections={[...visibility.hiddenSections, ...emptySections]}
          navSections={visibleSections(visibility).filter((section) => !isNestedSection(section.slug) && !empty.has(section.slug)).map((section) => ({
            href: `/${section.slug}`,
            label: section.name,
          }))}
          sectionSlugs={sections.map((section) => section.slug)}
          catalogSections={sections.map((section) => ({ slug: section.slug, name: section.name }))}
          catalogAisles={aisles}
        >
          {children}
        </StorefrontShell>
        <MetaPixel />
        <GoogleAnalytics />
        <ServiceWorkerRegister />
        {process.env.VERCEL ? <Analytics /> : null}
        <VisitBeacon />
      </body>
    </html>
  );
}
