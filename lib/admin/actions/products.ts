"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { destroyImage } from "@/lib/cloudinary";
import { env, isConfigured } from "@/lib/env";
import { warmImages } from "@/lib/image-widths";
import { slugify, SLUG_PATTERN } from "@/lib/slug";
import { supabaseAdmin } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";
import { NO_DATABASE, type ActionState } from "../result";
import { refreshCatalog } from "../revalidate";
import { assertAdmin } from "../session";

const money = z.number().min(0).max(100_000).multipleOf(0.01);

const productSchema = z
  .object({
    id: z.uuid().nullable(),
    name: z.string().trim().min(1, "Въведи име.").max(120),
    slug: z.string().trim().max(120),
    categoryIds: z.array(z.uuid()).min(1, "Избери поне една категория."),
    priceEur: money.refine((v) => v > 0, "Въведи цена."),
    compareAtPriceEur: money.nullable(),
    shortDescription: z.string().trim().max(400),
    description: z.string().trim().max(8000),
    materials: z.string().trim().max(300),
    size: z.string().trim().max(200),
    options: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Име на опцията.").max(60),
          values: z.array(z.string().trim().min(1).max(60)).min(1, "Поне една стойност.").max(30),
        }),
      )
      .max(3),
    images: z
      .array(z.object({ url: z.url(), publicId: z.string().max(200).nullable(), alt: z.string().trim().max(200) }))
      .max(20),
    stockStatus: z.enum(["in_stock", "out_of_stock"]),
    stockQty: z.number().int().min(0).max(10_000).nullable(),
    isCustom: z.boolean(),
    isVisible: z.boolean(),
    isFeatured: z.boolean(),
  })
  .refine((p) => p.compareAtPriceEur === null || p.compareAtPriceEur > p.priceEur, {
    path: ["compareAtPriceEur"],
    message: "Старата цена трябва да е по-висока от цената.",
  });

export type ProductInput = z.infer<typeof productSchema>;

export async function saveProduct(input: ProductInput): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Провери отбелязаните полета.", errors: fieldErrors(parsed.error) };
  const p = parsed.data;
  const slug = p.slug || slugify(p.name);
  if (!SLUG_PATTERN.test(slug)) {
    return { status: "error", message: "Провери отбелязаните полета.", errors: { slug: "Само малки латински букви, цифри и тирета." } };
  }

  const row = {
    name: p.name,
    slug,
    short_description: p.shortDescription,
    description: p.description,
    materials: p.materials,
    size: p.size,
    options: p.options,
    price_eur: p.priceEur,
    compare_at_price_eur: p.compareAtPriceEur,
    stock_status: p.stockQty === 0 ? "out_of_stock" : p.stockStatus,
    stock_qty: p.stockQty,
    is_custom: p.isCustom,
    is_visible: p.isVisible,
    is_featured: p.isFeatured,
  };

  const db = supabaseAdmin();
  let id = p.id;
  let removedImages: string[] = [];

  if (id) {
    const { data: before } = await db.from("product_images").select("cloudinary_public_id").eq("product_id", id);
    const keep = new Set(p.images.map((i) => i.publicId));
    removedImages = (before ?? []).map((r) => r.cloudinary_public_id as string | null).filter((x): x is string => Boolean(x) && !keep.has(x));
    const { error } = await db.from("products").update(row).eq("id", id);
    if (error) return dbError(error);
  } else {
    const { data, error } = await db.from("products").insert(row).select("id").single();
    if (error) return dbError(error);
    id = data.id as string;
  }

  // Children are replaced wholesale: simple, and the sets are tiny.
  const [cats, imgs] = await Promise.all([
    db.from("product_categories").delete().eq("product_id", id),
    db.from("product_images").delete().eq("product_id", id),
  ]);
  if (cats.error || imgs.error) return { status: "error", message: "Неуспешен запис на категориите или снимките." };
  const [catInsert, imgInsert] = await Promise.all([
    db.from("product_categories").insert(p.categoryIds.map((category_id) => ({ product_id: id, category_id }))),
    p.images.length
      ? db.from("product_images").insert(
          p.images.map((img, i) => ({
            product_id: id,
            url: img.url,
            cloudinary_public_id: img.publicId,
            alt: img.alt || p.name,
            sort_order: i,
          })),
        )
      : Promise.resolve({ error: null }),
  ]);
  if (catInsert.error || imgInsert.error) return { status: "error", message: "Неуспешен запис на категориите или снимките." };

  await Promise.all(removedImages.map(destroyImage));
  refreshCatalog();
  const cloud = env.cloudinaryCloudName;
  const photoIds = p.images.map((i) => i.publicId).filter((x): x is string => Boolean(x));
  // After the response: the first visitor should not wait for Cloudinary to render the sizes.
  if (cloud && photoIds.length) after(async () => void (await warmImages(cloud, photoIds)));
  if (!p.id) redirect(`/admin/produkti?added=${id}`);
  return { status: "success", message: "Продуктът е запазен. Сайтът е обновен." };
}

function dbError(error: { code?: string; message: string }): ActionState {
  if (error.code === "23505") return { status: "error", message: "Този slug вече се използва.", errors: { slug: "Вече се използва." } };
  console.error("[admin] product", error);
  return { status: "error", message: "Неуспешен запис." };
}

export async function deleteProduct(id: string): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  if (!z.uuid().safeParse(id).success) return { status: "error", message: "Невалиден продукт." };
  const db = supabaseAdmin();
  const { data: images } = await db.from("product_images").select("cloudinary_public_id").eq("product_id", id);
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) return { status: "error", message: "Продуктът не беше изтрит." };
  await Promise.all((images ?? []).map((r) => r.cloudinary_public_id as string | null).filter((x): x is string => Boolean(x)).map(destroyImage));
  refreshCatalog();
  redirect("/admin/produkti");
}
