/**
 * Imports the old shop (docs/old-site) into Supabase, with images copied to Cloudinary.
 * Safe to re-run: categories and products are upserted by slug, images keep stable public ids.
 *
 *   npm run import              # needs .env.local with Supabase (+ Cloudinary for images)
 *   npm run import -- --dry-run # prints what would be written, needs no keys
 */
import { createClient } from "@supabase/supabase-js";
import { v2 as cloudinary } from "cloudinary";
import { loadOldSiteCatalog } from "@/lib/catalog/old-site";
import type { ProductImage } from "@/lib/catalog/types";

const DRY_RUN = process.argv.includes("--dry-run");
const CLOUDINARY_FOLDER = "seraphe/products";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Липсва ${name} в .env.local`);
  return value;
}

async function copyToCloudinary(slug: string, images: ProductImage[]): Promise<ProductImage[]> {
  const result: ProductImage[] = [];
  for (const [index, image] of images.entries()) {
    const publicId = `${CLOUDINARY_FOLDER}/${slug}/${index + 1}`;
    // overwrite:false returns the existing asset on re-runs instead of uploading again.
    const uploaded = await cloudinary.uploader.upload(image.url, {
      public_id: publicId,
      overwrite: false,
      unique_filename: false,
      resource_type: "image",
    });
    result.push({ url: uploaded.secure_url, publicId: uploaded.public_id, alt: image.alt });
  }
  return result;
}

async function main() {
  const catalog = loadOldSiteCatalog();
  console.log(`Стар магазин: ${catalog.categories.length} категории, ${catalog.products.length} продукта.`);

  if (DRY_RUN) {
    for (const p of catalog.products) {
      console.log(`  ${p.slug}  ←  ${p.legacySlug}  (${p.images.length} снимки, ${p.priceEur} €)`);
    }
    return;
  }

  const db = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });

  const useCloudinary = Boolean(process.env.CLOUDINARY_URL);
  if (useCloudinary) {
    cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
  } else {
    console.warn("CLOUDINARY_URL липсва: снимките остават на seraphe.bg. Пуснете импорта отново след като го добавите.");
  }

  // Categories: parents first so children can reference them.
  const idBySeedId = new Map<string, string>();
  const ordered = [...catalog.categories].sort((a, b) => Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)));
  const legacyBySlug = Object.fromEntries(Object.entries(catalog.legacyCategorySlugs).map(([legacy, slug]) => [slug, legacy]));

  for (const c of ordered) {
    const { data, error } = await db
      .from("categories")
      .upsert(
        {
          name: c.name,
          slug: c.slug,
          legacy_slug: legacyBySlug[c.slug] ?? null,
          parent_id: c.parentId ? idBySeedId.get(c.parentId) : null,
          description: c.description,
          sort_order: c.sortOrder,
          is_visible: c.isVisible,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    idBySeedId.set(c.id, data.id);
  }
  console.log(`Категории: ${ordered.length} ✓`);

  for (const [index, p] of catalog.products.entries()) {
    const images = useCloudinary ? await copyToCloudinary(p.slug, p.images) : p.images;

    const { data, error } = await db
      .from("products")
      .upsert(
        {
          name: p.name,
          slug: p.slug,
          legacy_slug: p.legacySlug,
          short_description: p.shortDescription,
          description: p.description,
          materials: p.materials,
          size: p.size,
          options: p.options,
          price_eur: p.priceEur,
          compare_at_price_eur: p.compareAtPriceEur,
          stock_status: p.stockStatus,
          stock_qty: p.stockQty,
          is_custom: p.isCustom,
          is_visible: p.isVisible,
          is_featured: p.isFeatured,
          sort_order: p.sortOrder,
          created_at: p.createdAt,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    const productId: string = data.id;

    const links = p.categoryIds.map((id) => ({ product_id: productId, category_id: idBySeedId.get(id)! }));
    const replaceLinks = await db.from("product_categories").delete().eq("product_id", productId);
    if (replaceLinks.error) throw replaceLinks.error;
    const insertLinks = await db.from("product_categories").insert(links);
    if (insertLinks.error) throw insertLinks.error;

    const replaceImages = await db.from("product_images").delete().eq("product_id", productId);
    if (replaceImages.error) throw replaceImages.error;
    const insertImages = await db.from("product_images").insert(
      images.map((img, i) => ({
        product_id: productId,
        url: img.url,
        cloudinary_public_id: img.publicId,
        alt: img.alt,
        sort_order: i,
      })),
    );
    if (insertImages.error) throw insertImages.error;

    console.log(`  [${index + 1}/${catalog.products.length}] ${p.name} ✓`);
  }

  console.log("Готово.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
