/** Renders the shop's photo sizes in Cloudinary ahead of visitors: npm run warm-images. Safe to repeat. */
import { createClient } from "@supabase/supabase-js";
import { warmImages } from "../lib/image-widths";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!url || !key || !cloud) throw new Error("Липсват ключове за Supabase или Cloudinary в .env.local");

  const { data, error } = await createClient(url, key).from("product_images").select("cloudinary_public_id");
  if (error) throw error;
  const ids = data.map((r) => r.cloudinary_public_id as string | null).filter((id): id is string => Boolean(id));
  const failed = await warmImages(cloud, ids, 16);
  console.log(`Снимки: ${ids.length}, неуспешни заявки: ${failed}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
