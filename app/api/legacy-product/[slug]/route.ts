import { getProductByLegacySlug } from "@/lib/catalog";

/**
 * Old product URLs (/produkt/<cyrillic slug>), sent here by proxy.ts. The lookup lives in a route
 * handler because a statically cached page cannot be served from a non-ASCII path on Vercel (500).
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/legacy-product/[slug]">) {
  const { slug } = await params;
  const product = await getProductByLegacySlug(safeDecode(slug));
  // Unknown slug: a temporary redirect, so nothing wrong gets remembered.
  const target = product ? `/produkt/${product.slug}` : "/bizhuta";
  return new Response(null, { status: product ? 301 : 307, headers: { Location: target } });
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
