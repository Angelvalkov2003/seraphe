"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { slugify, SLUG_PATTERN } from "@/lib/slug";
import { supabaseAdmin } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";
import { NO_DATABASE, type ActionState } from "../result";
import { refreshCatalog } from "../revalidate";
import { assertAdmin } from "../session";

const categorySchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(1, "Въведи име.").max(80),
  slug: z.string().trim().max(80),
  parentId: z.uuid().nullable(),
  description: z.string().trim().max(600),
  imageUrl: z.string().url().nullable(),
  imagePublicId: z.string().max(200).nullable(),
  isVisible: z.boolean(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export async function saveCategory(input: CategoryInput): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Провери полетата.", errors: fieldErrors(parsed.error) };
  const c = parsed.data;
  const slug = c.slug ? c.slug : slugify(c.name);
  if (!SLUG_PATTERN.test(slug)) return { status: "error", message: "Провери полетата.", errors: { slug: "Само малки латински букви, цифри и тирета." } };

  const db = supabaseAdmin();
  if (c.parentId) {
    if (c.parentId === c.id) return { status: "error", message: "Категорията не може да е родител на себе си." };
    const { data: parent } = await db.from("categories").select("parent_id").eq("id", c.parentId).single();
    if (parent?.parent_id) return { status: "error", message: "Позволено е само едно ниво на вложеност." };
    if (c.id) {
      const { count } = await db.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", c.id);
      if (count) return { status: "error", message: "Тази категория има подкатегории и не може да стане подкатегория." };
    }
  }

  const row = {
    name: c.name,
    slug,
    parent_id: c.parentId,
    description: c.description,
    image_url: c.imageUrl,
    image_public_id: c.imagePublicId,
    is_visible: c.isVisible,
  };

  let id = c.id;
  if (id) {
    const { error } = await db.from("categories").update(row).eq("id", id);
    if (error) return dbError(error);
  } else {
    const { data: last } = await db.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    const { data, error } = await db
      .from("categories")
      .insert({ ...row, sort_order: (last?.[0]?.sort_order ?? 0) + 1 })
      .select("id")
      .single();
    if (error) return dbError(error);
    id = data.id as string;
  }

  refreshCatalog();
  if (!c.id) redirect(`/admin/kategorii/${id}?saved=1`);
  return { status: "success", message: "Категорията е запазена." };
}

function dbError(error: { code?: string; message: string }): ActionState {
  if (error.code === "23505") return { status: "error", message: "Този slug вече се използва.", errors: { slug: "Вече се използва." } };
  console.error("[admin] category", error);
  return { status: "error", message: "Неуспешен запис." };
}

export async function deleteCategory(id: string): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  if (!z.uuid().safeParse(id).success) return { status: "error", message: "Невалидна категория." };
  const { error } = await supabaseAdmin().from("categories").delete().eq("id", id);
  if (error) return { status: "error", message: "Категорията не беше изтрита." };
  refreshCatalog();
  redirect("/admin/kategorii");
}

/** Swap with the neighbour among siblings (same parent). */
export async function moveCategory(id: string, direction: "up" | "down"): Promise<ActionState> {
  await assertAdmin();
  if (!isConfigured.supabase()) return NO_DATABASE;
  const db = supabaseAdmin();
  const { data: all, error } = await db.from("categories").select("id, parent_id, sort_order").order("sort_order");
  if (error || !all) return { status: "error", message: "Неуспешно пренареждане." };
  const me = all.find((c) => c.id === id);
  if (!me) return { status: "error", message: "Невалидна категория." };
  const siblings = all.filter((c) => c.parent_id === me.parent_id).map((c) => c.id as string);
  const i = siblings.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= siblings.length) return { status: "idle" };
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];

  // Keep the global order stable: siblings take the sort slots they already occupied.
  const slots = all.filter((c) => c.parent_id === me.parent_id).map((c) => c.sort_order as number);
  const others = all.filter((c) => c.parent_id !== me.parent_id);
  const ordered = [...others.map((c) => ({ id: c.id as string, s: c.sort_order as number })), ...siblings.map((sid, k) => ({ id: sid, s: slots[k] }))]
    .sort((a, b) => a.s - b.s)
    .map((c) => c.id);
  const { error: rpcError } = await db.rpc("reorder_rows", { p_table: "categories", p_ids: ordered });
  if (rpcError) return { status: "error", message: "Неуспешно пренареждане." };
  refreshCatalog();
  return { status: "success", message: "" };
}
