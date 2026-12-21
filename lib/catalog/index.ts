import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import { isConfigured } from "@/lib/env";
import { loadOldSiteCatalog } from "./old-site";
import { fetchCatalogFromSupabase } from "./supabase";
import { isAvailable, type Catalog, type Category, type Product, type ProductImage, type ProductSort } from "./types";

export const CATALOG_TAG = "catalog";

/**
 * The catalogue is small (tens of products), so it is fetched whole, cached under one tag
 * and filtered in memory. Admin mutations expire the tag, so changes show immediately.
 *
 * Until Supabase is configured, the export of the old shop is the read-only source.
 */
const loadCatalog = unstable_cache(
  async (): Promise<Catalog> => {
    if (isConfigured.supabase()) return fetchCatalogFromSupabase();
    const { categories, products } = loadOldSiteCatalog();
    return { categories, products };
  },
  [CATALOG_TAG],
  { tags: [CATALOG_TAG], revalidate: 3600 },
);

const getCatalog = cache(loadCatalog);

export const catalogSource = (): "supabase" | "old-site" =>
  isConfigured.supabase() ? "supabase" : "old-site";

export interface CategoryNode extends Category {
  children: Category[];
}

export async function getCategories(): Promise<Category[]> {
  const { categories } = await getCatalog();
  return categories.filter((c) => c.isVisible).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Top-level visible categories with their visible children, in display order. */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  const categories = await getCategories();
  return categories
    .filter((c) => !c.parentId)
    .map((parent) => ({ ...parent, children: categories.filter((c) => c.parentId === parent.id) }));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

function visibleProducts(catalog: Catalog): Product[] {
  return catalog.products.filter((p) => p.isVisible);
}

/** Available products first; sold-out ones keep their relative order at the end. */
function sortProducts(products: Product[], sort: ProductSort): Product[] {
  const compare: Record<ProductSort, (a: Product, b: Product) => number> = {
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    "price-asc": (a, b) => a.priceEur - b.priceEur,
    "price-desc": (a, b) => b.priceEur - a.priceEur,
  };
  return [...products].sort(
    (a, b) => Number(!isAvailable(a)) - Number(!isAvailable(b)) || compare[sort](a, b),
  );
}

export async function getProducts(options: { categorySlug?: string; sort?: ProductSort } = {}): Promise<Product[]> {
  const catalog = await getCatalog();
  let products = visibleProducts(catalog);

  if (options.categorySlug) {
    const categories = catalog.categories.filter((c) => c.isVisible);
    const category = categories.find((c) => c.slug === options.categorySlug);
    if (!category) return [];
    const ids = new Set([category.id, ...categories.filter((c) => c.parentId === category.id).map((c) => c.id)]);
    products = products.filter((p) => p.categoryIds.some((id) => ids.has(id)));
  }

  return sortProducts(products, options.sort ?? "new");
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const products = await getProducts();
  const featured = products.filter((p) => p.isFeatured && isAvailable(p));
  return (featured.length ? featured : products).slice(0, limit);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const catalog = await getCatalog();
  return visibleProducts(catalog).find((p) => p.slug === slug) ?? null;
}

export async function getProductByLegacySlug(legacySlug: string): Promise<Product | null> {
  const catalog = await getCatalog();
  return visibleProducts(catalog).find((p) => p.legacySlug === legacySlug) ?? null;
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const products = await getProducts();
  const shared = (p: Product) => p.categoryIds.filter((id) => product.categoryIds.includes(id)).length;
  return products
    .filter((p) => p.id !== product.id && isAvailable(p))
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, limit);
}

/** Primary category (deepest match) for breadcrumbs. */
export async function getPrimaryCategory(product: Product): Promise<{ category: Category; parent: Category | null } | null> {
  const categories = await getCategories();
  const own = categories.filter((c) => product.categoryIds.includes(c.id));
  const category = own.find((c) => c.parentId) ?? own[0];
  if (!category) return null;
  return { category, parent: categories.find((c) => c.id === category.parentId) ?? null };
}


/** An image of a product by slug, for editorial blocks; falls back to a featured product. */
export async function getEditorialImage(slug: string, index = 0): Promise<{ image: ProductImage; product: Product } | null> {
  const product = (await getProductBySlug(slug)) ?? (await getFeaturedProducts(1))[0];
  const image = product?.images[index] ?? product?.images[0];
  return product && image ? { image, product } : null;
}

/** Tile image for a category: its own image if set, else a chosen or first product's photo. */
export async function getCategoryTileImage(category: Category, preferredSlug?: string): Promise<ProductImage | null> {
  if (category.imageUrl) return { url: category.imageUrl, publicId: category.imagePublicId, alt: category.name };
  const preferred = preferredSlug ? await getProductBySlug(preferredSlug) : null;
  const product = preferred ?? (await getProducts({ categorySlug: category.slug }))[0];
  const image = product?.images[0];
  return image ? { ...image, alt: category.name } : null;
}
