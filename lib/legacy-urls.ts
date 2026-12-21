/**
 * 301 map from the old WordPress/WooCommerce site (seraphe.bg) to the new routes.
 * Keys are decoded paths without the trailing slash. Old product URLs (/produkt/<cyrillic slug>)
 * are resolved by the product page itself through `legacy_slug` in the database.
 */
export const LEGACY_PAGES: Record<string, string> = {
  "/за-нас": "/za-nas",
  "/защо-seraphe": "/zashto-seraphe",
  "/защо-seraphè": "/zashto-seraphe",
  "/свържи-се-с-нас": "/kontakti",
  "/контакти": "/kontakti",
  "/отзиви": "/otzivi",
  "/общи-условия": "/obshti-usloviya",
  "/privacy-policy": "/poveritelnost",
  "/политика-за-поверителност": "/poveritelnost",
  "/политика-за-бисквитките": "/biskvitki",
  "/refund_returns": "/vrashtane",
  "/магазин": "/bizhuta",
  "/shop": "/bizhuta",
  "/produkt": "/bizhuta",
  "/produkt-kategoriya": "/bizhuta",
  "/porachka-2": "/porachka",
  "/moyat-profil": "/",
  "/my-account": "/",
  "/cart": "/kolichka",
  "/checkout": "/porachka",
};

/** WooCommerce category slugs (last path segment) → new category slugs. Mirrors CATEGORY_SEED. */
export const LEGACY_CATEGORIES: Record<string, string> = {
  "колиета": "kolieta",
  "гривни": "grivni",
  "обеци": "obetsi",
  "комплекти": "komplekti",
  "комплект-колие-и-гривна": "kolie-i-grivna",
  "комплект-колие-и-обеци": "kolie-i-obetsi",
};

export function legacyRedirect(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname).toLocaleLowerCase("bg-BG").replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
  if (LEGACY_PAGES[path]) return LEGACY_PAGES[path];

  const category = path.match(/^\/(?:produkt-kategoriya|product-category|категория-продукт)\/(.+)$/);
  if (category) {
    const last = category[1].split("/").filter(Boolean).at(-1) ?? "";
    return LEGACY_CATEGORIES[last] ? `/bizhuta/${LEGACY_CATEGORIES[last]}` : "/bizhuta";
  }
  return null;
}
