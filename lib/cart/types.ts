export interface CartLine {
  /** productId + chosen options + custom text: the same jewel in two lengths is two lines. */
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: { url: string; publicId: string | null } | null;
  /** For display only. The server recomputes every price from the database. */
  priceEur: number;
  options: Record<string, string>;
  customText: string;
  qty: number;
}

export const MAX_QTY_PER_LINE = 10;

export function lineKey(productId: string, options: Record<string, string>, customText: string): string {
  const opts = Object.keys(options)
    .sort()
    .map((k) => `${k}=${options[k]}`)
    .join("&");
  return [productId, opts, customText.trim()].join("|");
}
