import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { LEGAL_PAGES, NAV_PAGES, siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);

  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/bizhuta`, changeFrequency: "weekly", priority: 0.9 },
    ...categories.map((c) => ({ url: `${base}/bizhuta/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: `${base}/produkt/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      images: p.images.slice(0, 1).map((i) => i.url),
    })),
    ...NAV_PAGES.map((p) => ({ url: `${base}${p.href}`, changeFrequency: "yearly" as const, priority: 0.5 })),
    ...LEGAL_PAGES.map((p) => ({ url: `${base}${p.href}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
