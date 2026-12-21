import "server-only";

import { supabaseAdmin } from "@/lib/supabase/server";
import type { Catalog, Category, Product, ProductOption, StockStatus } from "./types";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description: string;
  image_url: string | null;
  image_public_id: string | null;
  sort_order: number;
  is_visible: boolean;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  legacy_slug: string | null;
  short_description: string;
  description: string;
  materials: string;
  size: string;
  options: ProductOption[];
  price_eur: string | number;
  compare_at_price_eur: string | number | null;
  stock_status: StockStatus;
  stock_qty: number | null;
  is_custom: boolean;
  is_visible: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  product_categories: { category_id: string }[];
  product_images: { url: string; cloudinary_public_id: string | null; alt: string; sort_order: number }[];
}

export const PRODUCT_SELECT =
  "*, product_categories(category_id), product_images(url, cloudinary_public_id, alt, sort_order)";

export function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    parentId: row.parent_id,
    description: row.description,
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    sortOrder: row.sort_order,
    isVisible: row.is_visible,
  };
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    legacySlug: row.legacy_slug,
    name: row.name,
    shortDescription: row.short_description,
    description: row.description,
    materials: row.materials,
    size: row.size,
    options: Array.isArray(row.options) ? row.options : [],
    priceEur: Number(row.price_eur),
    compareAtPriceEur: row.compare_at_price_eur === null ? null : Number(row.compare_at_price_eur),
    stockStatus: row.stock_status,
    stockQty: row.stock_qty,
    isCustom: row.is_custom,
    isVisible: row.is_visible,
    isFeatured: row.is_featured,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    categoryIds: row.product_categories.map((pc) => pc.category_id),
    images: [...row.product_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({ url: img.url, publicId: img.cloudinary_public_id, alt: img.alt })),
  };
}

/** The whole catalogue, hidden rows included; callers filter for the public site. */
export async function fetchCatalogFromSupabase(): Promise<Catalog> {
  const db = supabaseAdmin();
  const [categories, products] = await Promise.all([
    db.from("categories").select("*").order("sort_order"),
    db.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }),
  ]);
  if (categories.error) throw categories.error;
  if (products.error) throw products.error;

  return {
    categories: (categories.data as CategoryRow[]).map(mapCategory),
    products: (products.data as ProductRow[]).map(mapProduct),
  };
}
