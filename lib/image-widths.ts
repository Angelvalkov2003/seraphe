/**
 * The widths photos are served in. Few on purpose: Cloudinary renders each one on its first
 * request (about half a second), so every extra width is another slow first view.
 */
export const DEVICE_WIDTHS = [640, 828, 1080, 1600];
export const IMAGE_WIDTHS = [64, 128, 256, 384];

/** What shop pages usually request; rendered ahead of the first visitor by warmImages. */
const WARM_WIDTHS = [128, 256, 384, 640, 828, 1080];

export function cloudinaryUrl(cloud: string, publicId: string, width: number, quality: number | "auto" = "auto") {
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_${quality},c_limit,w_${width}/${publicId}`;
}

/** Requests every width once, so Cloudinary has them ready. Returns how many failed. */
export async function warmImages(cloud: string, publicIds: string[], concurrency = 8): Promise<number> {
  const queue = publicIds.flatMap((id) => WARM_WIDTHS.map((width) => cloudinaryUrl(cloud, id, width)));
  let failed = 0;
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try {
        const res = await fetch(url, { headers: { Accept: "image/avif,image/webp,image/*" }, cache: "no-store" });
        await res.arrayBuffer();
        if (!res.ok) failed++;
      } catch {
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return failed;
}
