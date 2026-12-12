import Script from "next/script";
import { GA4_MEASUREMENT_ID } from "@/lib/site";

/**
 * Google Analytics 4 (gtag.js). Loads only when NEXT_PUBLIC_GA4_MEASUREMENT_ID is set.
 * Page changes inside the app are counted by GA4's enhanced measurement ("page changes based on
 * browser history events", on by default), so no extra page_view calls are sent here.
 * Runs alongside the Meta Pixel; neither depends on the other.
 */
export default function GoogleAnalytics() {
  if (!/^G-[A-Z0-9]+$/i.test(GA4_MEASUREMENT_ID)) return null;

  return (
    <>
      <Script
        id="ga4-gtag-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-gtag-init" strategy="afterInteractive">{`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA4_MEASUREMENT_ID}');
`}</Script>
    </>
  );
}
