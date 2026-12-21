/**
 * Brand facts shared by the whole site. Texts come verbatim from docs/old-site/pages.md.
 * Values the owner can change at runtime (phone, e-mail, free-shipping threshold, banner)
 * live in the `settings` table; these are their defaults.
 */
export const SITE = {
  name: "Seraphè",
  tagline: "Сияй. Без извинение.",
  description:
    "Ръчно изработени дамски бижута от естествени камъни, перли и кристали. Всяка поръчка е опакована като подарък.",
  locale: "bg_BG",
  phone: "+359 896 680 066",
  email: "info@seraphe.bg",
  makingTime: "до 5 работни дни",
  social: {
    instagram: "https://www.instagram.com/seraphe.jewelry/",
    facebook: "https://www.facebook.com/profile.php?id=61581278051747",
    tiktok: "https://www.tiktok.com/@seraph293",
  },
  instagramHandle: "@seraphe.jewelry",
  company: {
    name: "„Михайлови Партнърс“ ООД",
    eik: "207566896",
    address: "гр. Видин, ул. „Екзарх Йосиф“ I-126",
  },
  returnAddress: {
    econt: "гр. Видин, офис „Авангард Калето“, получател Михайлови Партнърс, тел. 0896680066",
  },
} as const;

export function siteUrl(path = ""): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${path}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export const NAV_PAGES = [
  { href: "/za-nas", label: "За нас" },
  { href: "/zashto-seraphe", label: "Защо Seraphè" },
  { href: "/otzivi", label: "Отзиви" },
  { href: "/kontakti", label: "Контакти" },
] as const;

export const LEGAL_PAGES = [
  { href: "/obshti-usloviya", label: "Общи условия" },
  { href: "/poveritelnost", label: "Политика за поверителност" },
  { href: "/biskvitki", label: "Политика за бисквитките" },
  { href: "/vrashtane", label: "Връщане и замяна" },
] as const;

/** The plum of logo.png, for browser chrome and the PWA manifest (CSS uses the theme tokens). */
export const THEME_COLOR = "#402742";
