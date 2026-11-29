/**
 * Paths only scanners ask for (/.env, /wp-login.php, /.git/config): the Worker answers 404 itself
 * instead of starting the Next server (2-6 s of CPU). Files that do exist (public/, _next/static) are
 * served before the Worker runs, and routes with an extension are listed in ROUTES.
 */
const ROUTES = /^\/(sitemap|merchant-feed)\.xml$|^\/robots\.txt$|^\/(favicon\.ico|icon\.png|apple-icon\.png)$/;
const DOT_SEGMENT = /\/\.[^/]/;
const FILE =
  /\.(php\w*|phtml|env\w*|asp|aspx|jsp|cgi|pl|alfa|sql|sqlite|db|bak|old|save|swp|suspected|ya?ml|ini|log|conf|cfg|pem|key|zip|tar|gz|tgz|rar|7z|json|xml|txt|js|map|css|woff2?|ttf|png|jpe?g|webp|avif|gif|svg|ico|mp4|html?)~?$/i;
const NAMED = /^\/(wp-(admin|includes|content|json)|cgi-bin|phpmyadmin|_profiler)(\/|$)/i;

export function isJunkPath(pathname: string): boolean {
  if (ROUTES.test(pathname)) return false;
  if (DOT_SEGMENT.test(pathname)) return true;
  // Product pages and photos decide for themselves.
  if (/^\/(product|img)\//.test(pathname) || pathname.startsWith("/api/small-photo/")) return false;
  return FILE.test(pathname) || NAMED.test(pathname);
}
