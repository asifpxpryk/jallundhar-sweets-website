export const SITE_URL = "https://www.jallundharmain.com";
export const SITE_NAME = "Jallundhar Sweets & Bakers";
/** Max 60 characters (search result title length). */
export const SITE_TITLE = "Jallundhar Sweets & Bakers | Bakery in Rahim Yar Khan";
/** Max 155 characters (search snippet length). */
export const SITE_DESCRIPTION =
  "Jallundhar Sweets & Bakers, since 1959: sweets, bread and cakes. Order online or on WhatsApp. We deliver from Rahim Yar Khan to all over Pakistan.";
export const OG_IMAGE = { url: "/og-share.jpg", width: 1200, height: 630, alt: "Jallundhar Sweets & Bakers shop front" };
export const SITE_BRAND = "Jallundhar Sweets";
/** Other names this website goes by, for the site name Google shows above a search result. */
export const SITE_ALTERNATE_NAMES = [SITE_BRAND, "Jallundhar Sweets and Bakers", "jallundharmain.com"];
export const SITE_PHONE = "+923001538440";
export const SITE_PHONE_DISPLAY = "0300 153 8440";
export const SITE_STREET = "Shahi Road";
/** Full street address used in structured data (matches the Google Business Profile). */
export const SITE_STREET_ADDRESS = "22 Shahi Road";
/**
 * People in the city find the shop by searching "bakery in Rahim Yar Khan" and the like, so the home page and every
 * category page name it in the title and the big heading (the owner, 28 Dec 2026). It is also on the address, Visit
 * and Live Kitchen pages. Product titles and texts leave it out, and delivery is never limited to it (SITE_DELIVERY_AREA).
 * lib/cityMentions.test.ts lists the files that may name it.
 */
export const SITE_CITY = "Rahim Yar Khan";
export const SITE_REGION = "Punjab";
/** Where the shop delivers (the owner, 24 Dec 2026): anywhere in the country, website and WhatsApp orders alike. */
export const SITE_DELIVERY_AREA = "all over Pakistan";
export const SITE_COUNTRY = "PK";
export const SITE_POSTAL_CODE = "64200";
/** Full postal address for display (footer, header, home page). */
export const SITE_FULL_ADDRESS = "22 Shahi Road, Rahim Yar Khan 64200, Punjab, Pakistan";
export const SITE_GEO = { latitude: 28.422666, longitude: 70.306229 };
export const SITE_FOUNDING_YEAR = "1959";
export const SITE_WHATSAPP_URL = "https://wa.me/923001538440";
/** Phone in international format for structured data. */
export const SITE_PHONE_INTL = "+92-300-1538440";
/**
 * Shop (sweets, bakery, general store) opening hours, 24-hour "HH:MM" in Pakistan time, every day.
 * Closing after midnight is fine ("02:00" = 2 AM the next morning). Used by the Visit page and Google structured data.
 */
export const SHOP_HOURS: { opens: string; closes: string } | null = { opens: "07:00", closes: "02:00" };
/**
 * Google Analytics 4 Measurement ID ("G-XXXXXXXXXX"). Set NEXT_PUBLIC_GA4_MEASUREMENT_ID in the hosting
 * environment; while it is empty no Google Analytics code is loaded.
 */
export const GA4_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim() || "";
export const SITE_FACEBOOK_URL = "https://www.facebook.com/jallundharshahiroad/";
export const DELIVERY_NOTE =
  "Delivery charges vary by location and will be confirmed on WhatsApp";
/** Smallest cart (in rupees, before delivery) the site will take an order for. */
export const MIN_ORDER_TOTAL = 500;
export const SHOP_MAP_URL ="https://maps.app.goo.gl/gTMMxVSkTRYwe5M49";
export const SHOP_MAP_EMBED_URL = "https://www.google.com/maps?q=28.422666,70.306229&output=embed";
export const ADMIN_UI_COOKIE = "jallundhar_admin_ui";
