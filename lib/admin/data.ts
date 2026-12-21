import "server-only";

import { loadOldSiteCatalog } from "@/lib/catalog/old-site";
import { fetchCatalogFromSupabase } from "@/lib/catalog/supabase";
import type { Catalog } from "@/lib/catalog/types";
import { isConfigured } from "@/lib/env";
import type { OrderStatus } from "@/lib/orders/types";
import { supabaseAdmin } from "@/lib/supabase/server";

/** Always fresh (no cache) and hidden rows included. Without a database: the old site, read-only. */
export async function adminCatalog(): Promise<Catalog & { readOnly: boolean }> {
  if (isConfigured.supabase()) return { ...(await fetchCatalogFromSupabase()), readOnly: false };
  const { categories, products } = loadOldSiteCatalog();
  return { categories, products, readOnly: true };
}

export interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  phone: string;
  email: string | null;
  note: string;
  delivery_type: "office" | "address" | "apm";
  econt_city_id: number | null;
  econt_city_name: string | null;
  econt_post_code: string | null;
  econt_office_code: string | null;
  econt_office_name: string | null;
  address_json: { street?: string; num?: string; other?: string } | null;
  subtotal_eur: number;
  shipping_eur: number | null;
  total_eur: number;
  econt_shipment_number: string | null;
  econt_label_url: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  options: Record<string, string>;
  custom_text: string;
  unit_price_eur: number;
  qty: number;
}

export interface OrderHistoryRow {
  id: string;
  status: string;
  note: string;
  created_at: string;
}

const toOrder = (r: OrderRow): OrderRow => ({
  ...r,
  subtotal_eur: Number(r.subtotal_eur),
  shipping_eur: r.shipping_eur === null ? null : Number(r.shipping_eur),
  total_eur: Number(r.total_eur),
});

export async function listOrders({ status, q }: { status?: string; q?: string }): Promise<OrderRow[]> {
  if (!isConfigured.supabase()) return [];
  let query = supabaseAdmin().from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  if (q) {
    const term = q.replace(/[%,()]/g, " ").trim();
    query = query.or(`order_number.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data as OrderRow[]).map(toOrder);
}

export async function countNewOrders(): Promise<number> {
  if (!isConfigured.supabase()) return 0;
  const { count, error } = await supabaseAdmin().from("orders").select("id", { count: "exact", head: true }).eq("status", "new");
  if (error) throw error;
  return count ?? 0;
}

export async function getOrder(
  id: string,
): Promise<{ order: OrderRow; items: OrderItemRow[]; history: OrderHistoryRow[] } | null> {
  if (!isConfigured.supabase() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = supabaseAdmin();
  const [order, items, history] = await Promise.all([
    db.from("orders").select("*").eq("id", id).maybeSingle(),
    db.from("order_items").select("*").eq("order_id", id),
    db.from("order_status_history").select("*").eq("order_id", id).order("created_at"),
  ]);
  if (order.error) throw order.error;
  if (items.error) throw items.error;
  if (history.error) throw history.error;
  if (!order.data) return null;
  return {
    order: toOrder(order.data as OrderRow),
    items: (items.data as OrderItemRow[]).map((r) => ({ ...r, unit_price_eur: Number(r.unit_price_eur) })),
    history: history.data as OrderHistoryRow[],
  };
}
