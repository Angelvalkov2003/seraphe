"use server";

import { signUpload, type UploadSignature } from "@/lib/cloudinary";
import { SLUG_PATTERN } from "@/lib/slug";
import { assertAdmin } from "../session";

/** Folders are fixed by the server: seraphe/products/<slug> or seraphe/categories. */
export async function getUploadSignature(kind: "product" | "category", slug: string): Promise<UploadSignature | null> {
  await assertAdmin();
  const safe = SLUG_PATTERN.test(slug) ? slug : "draft";
  return signUpload(kind === "product" ? `seraphe/products/${safe}` : "seraphe/categories");
}
