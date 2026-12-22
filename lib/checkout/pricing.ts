import "server-only";

import { isConfigured } from "@/lib/env";
import { loadOldSiteCatalog } from "@/lib/catalog/old-site";
import { mapProduct, PRODUCT_SELECT } from "@/lib/catalog/supabase";
import { isAvailable, type Product } from "@/lib/catalog/types";
import { fromCents, toCents } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { supabaseAdmin } from "@/lib/supabase/server";
import { quoteShipping } from "@/lib/econt/shipping";
import type { CartItemInput, DeliveryInput } from "./schema";

export interface PricedLine {
  productId: string;
  slug: string;
  name: string;
  image: { url: string; publicId: string | null } | null;
  unitPriceEur: number;
  qty: number;
  options: Record<string, string>;
  customText: string;
}

export interface LineProblem {
  productId: string;
  reason: "missing" | "unavailable" | "options";
}

export interface Quote {
  lines: PricedLine[];
  problems: LineProblem[];
  subtotalEur: number;
  /** null: the courier's tariff applies (Econt unreachable or not configured). */
  shippingEur: number | null;
  freeShipping: boolean;
  freeShippingThresholdEur: number;
  totalEur: number;
  shippingNote: string | null;
  /** The chosen office cannot take the parcel: the order must not go through with it. */
  officeProblem: string | null;
}

/** Always reads products fresh from the database: prices from the browser are never trusted. */
async function freshProducts(ids: string[]): Promise<Map<string, Product>> {
  if (isConfigured.supabase()) {
    const uuid = /^[0-9a-f-]{36}$/i;
    const valid = ids.filter((id) => uuid.test(id));
    if (valid.length === 0) return new Map();
    const { data, error } = await supabaseAdmin().from("products").select(PRODUCT_SELECT).in("id", valid);
    if (error) throw error;
    return new Map(data.map((row) => [row.id as string, mapProduct(row)]));
  }
  const { products } = loadOldSiteCatalog();
  return new Map(products.filter((p) => ids.includes(p.id)).map((p) => [p.id, p]));
}

function optionsValid(product: Product, options: Record<string, string>): boolean {
  const keys = Object.keys(options);
  if (keys.length !== product.options.length) return false;
  return product.options.every((o) => o.values.includes(options[o.name] ?? ""));
}

export async function priceCart(items: CartItemInput[]): Promise<Pick<Quote, "lines" | "problems" | "subtotalEur">> {
  const products = await freshProducts([...new Set(items.map((i) => i.productId))]);
  const lines: PricedLine[] = [];
  const problems: LineProblem[] = [];

  for (const item of items) {
    const product = products.get(item.productId);
    if (!product || !product.isVisible) {
      problems.push({ productId: item.productId, reason: "missing" });
      continue;
    }
    if (!isAvailable(product) || (product.stockQty !== null && product.stockQty < item.qty)) {
      problems.push({ productId: item.productId, reason: "unavailable" });
      continue;
    }
    if (!optionsValid(product, item.options)) {
      problems.push({ productId: item.productId, reason: "options" });
      continue;
    }
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ? { url: product.images[0].url, publicId: product.images[0].publicId } : null,
      unitPriceEur: product.priceEur,
      qty: item.qty,
      options: item.options,
      customText: product.isCustom ? item.customText : "",
    });
  }

  const subtotalEur = fromCents(lines.reduce((sum, l) => sum + toCents(l.unitPriceEur) * l.qty, 0));
  return { lines, problems, subtotalEur };
}

export async function quote(items: CartItemInput[], delivery: DeliveryInput | null): Promise<Quote> {
  const [{ lines, problems, subtotalEur }, settings] = await Promise.all([priceCart(items), getSettings()]);
  const threshold = settings.free_shipping_threshold_eur;
  const freeShipping = threshold > 0 && subtotalEur >= threshold;

  let shippingEur: number | null = null;
  let shippingNote: string | null = null;
  let officeProblem: string | null = null;

  if (delivery && lines.length > 0) {
    const result = await quoteShipping({
      delivery,
      codAmountEur: subtotalEur,
      senderPays: freeShipping,
      weightKg: settings.parcel_weight_kg,
      sender: settings.econt_sender,
    });
    if (!result.ok && result.officeRejected) {
      officeProblem = result.message;
    } else if (result.ok) {
      shippingEur = freeShipping ? 0 : result.receiverDueEur;
    } else {
      shippingEur = freeShipping ? 0 : null;
      shippingNote = freeShipping ? null : result.message;
    }
  } else if (freeShipping) {
    shippingEur = 0;
  }

  const totalEur = fromCents(toCents(subtotalEur) + toCents(shippingEur ?? 0));
  return { lines, problems, subtotalEur, shippingEur, freeShipping, freeShippingThresholdEur: threshold, totalEur, shippingNote, officeProblem };
}
